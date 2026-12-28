using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace GenerationZukunftApp
{
    internal static class Program
    {
        private const string InstanceMutexName = @"Local\GenerationZukunft_AppInstance";
        private const int MaxConcurrentConnections = 16;
        private const int MaxHeaderBytes = 65536;
        private const int SocketTimeoutMs = 5000;
        private const int MaxIdleSecondsAfterHandoff = 1800;

        private static string _webRoot;
        private static string _webRootWithSep;
        private static TcpListener _listener;
        private static volatile bool _shuttingDown;
        private static Semaphore _connectionSemaphore;
        private static long _lastRequestTicksUtc;
        private static long _requestCount;

        [STAThread]
        private static int Main(string[] args)
        {
            if (args != null && args.Length > 0 && IsFlag(args[0], "--self-test"))
            {
                string reportPath = null;
                for (int i = 1; i < args.Length; i++)
                {
                    if (IsFlag(args[i], "--self-test-report") && i + 1 < args.Length)
                    {
                        reportPath = args[i + 1];
                        i++;
                    }
                    else if (args[i].StartsWith("--self-test-report=", StringComparison.OrdinalIgnoreCase))
                    {
                        reportPath = args[i].Substring("--self-test-report=".Length);
                    }
                }
                return RunSelfTest(reportPath);
            }

            bool createdNew = false;
            Mutex instanceMutex = null;
            string logPath = null;

            try
            {
                string localApp = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
                string baseDir = Path.Combine(localApp, "GenerationZukunft");
                Directory.CreateDirectory(baseDir);
                logPath = Path.Combine(baseDir, "startup.log");

                string profileDir = Path.Combine(baseDir, "BrowserProfile");
                string portFile = Path.Combine(baseDir, "active_port.txt");

                instanceMutex = new Mutex(true, InstanceMutexName, out createdNew);

                if (!createdNew)
                {
                    int existingPort = WaitForExistingPort(portFile, 2500);
                    if (existingPort > 0)
                    {
                        string existingUrl = string.Format("http://127.0.0.1:{0}/index.html", existingPort);
                        OpenBrowserWindow(existingUrl, profileDir, false);
                    }
                    return 0;
                }

                string shortHash;
                _webRoot = ExtractEmbeddedBundleIfChanged(baseDir, out shortHash);
                _webRootWithSep = NormalizeDirWithSep(_webRoot);
                CleanupOldBundleDirs(baseDir, _webRoot);
                Directory.CreateDirectory(profileDir);

                int port = StartTcpServer();
                WriteTextAtomic(portFile, port.ToString());
                string url = string.Format("http://127.0.0.1:{0}/index.html", port);

                Thread serverThread = new Thread(AcceptConnections);
                serverThread.IsBackground = true;
                serverThread.Name = "GZ_LoopbackAccept";
                serverThread.Start();

                OpenBrowserWindow(url, profileDir, true);

                StopTcpServer();
                DeleteFileSafe(portFile);
                return 0;
            }
            catch (Exception ex)
            {
                StopTcpServer();
                WriteErrorLog(logPath, ex);
                string details = ex.Message;
                if (!string.IsNullOrEmpty(logPath))
                {
                    details += "\n\nDiagnose-Protokoll:\n" + logPath;
                }
                MessageBox.Show(
                    "Fehler beim Starten von Generation Zukunft:\n\n" + details,
                    "Generation Zukunft",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return 1;
            }
            finally
            {
                if (instanceMutex != null)
                {
                    if (createdNew)
                    {
                        try
                        {
                            instanceMutex.ReleaseMutex();
                        }
                        catch
                        {
                        }
                    }
                    instanceMutex.Dispose();
                }
            }
        }

        private static bool IsFlag(string value, string expected)
        {
            return string.Equals(value, expected, StringComparison.OrdinalIgnoreCase);
        }

        private static int WaitForExistingPort(string portFile, int timeoutMs)
        {
            int elapsed = 0;
            while (elapsed <= timeoutMs)
            {
                try
                {
                    if (File.Exists(portFile))
                    {
                        string text = File.ReadAllText(portFile).Trim();
                        int parsed;
                        if (int.TryParse(text, out parsed) && parsed > 0 && parsed <= 65535)
                        {
                            return parsed;
                        }
                    }
                }
                catch
                {
                }
                Thread.Sleep(100);
                elapsed += 100;
            }
            return 0;
        }

        private static void OpenBrowserWindow(string url, string profileDir, bool waitForSessionEnd)
        {
            string browser = FindAppBrowser();
            if (!string.IsNullOrEmpty(browser))
            {
                ProcessStartInfo psi = new ProcessStartInfo();
                psi.FileName = browser;
                psi.Arguments = string.Format(
                    "--app={0} \"--user-data-dir={1}\" --window-size=1280,840 --no-first-run --no-default-browser-check --disable-features=Translate",
                    url,
                    profileDir
                );
                psi.UseShellExecute = false;

                DateTime launchUtc = DateTime.UtcNow;
                using (Process proc = Process.Start(psi))
                {
                    if (waitForSessionEnd && proc != null)
                    {
                        proc.WaitForExit();
                        double ranSeconds = (DateTime.UtcNow - launchUtc).TotalSeconds;
                        // Chromium/Edge kann sofort an einen laufenden Hintergrundprozess uebergeben und beenden.
                        if (ranSeconds < 6.0 || IsProfileLocked(profileDir))
                        {
                            WaitWhileBrowserSessionActive(profileDir);
                        }
                    }
                }
            }
            else
            {
                Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
                if (waitForSessionEnd)
                {
                    WaitWhileRequestsActive();
                }
            }
        }

        private static void WaitWhileBrowserSessionActive(string profileDir)
        {
            string lockFile = Path.Combine(profileDir, "lockfile");
            DateTime startWait = DateTime.UtcNow;
            DateTime graceDeadline = startWait.AddSeconds(20);
            DateTime maxDeadline = startWait.AddHours(6);
            bool sawLock = false;

            while (!_shuttingDown && DateTime.UtcNow < maxDeadline)
            {
                Thread.Sleep(500);
                bool locked = IsFileExclusivelyLocked(lockFile);
                if (locked)
                {
                    sawLock = true;
                    continue;
                }

                if (sawLock)
                {
                    // Browser-Profil wurde sauber freigegeben -> Fenster ist geschlossen.
                    break;
                }

                long lastTicks = Interlocked.Read(ref _lastRequestTicksUtc);
                DateTime lastActivity = lastTicks > 0 ? new DateTime(lastTicks, DateTimeKind.Utc) : startWait;
                if (DateTime.UtcNow > graceDeadline && (DateTime.UtcNow - lastActivity).TotalSeconds > MaxIdleSecondsAfterHandoff)
                {
                    break;
                }
            }
        }

        private static void WaitWhileRequestsActive()
        {
            DateTime startWait = DateTime.UtcNow;
            DateTime maxDeadline = startWait.AddHours(3);
            while (!_shuttingDown && DateTime.UtcNow < maxDeadline)
            {
                Thread.Sleep(1000);
                long lastTicks = Interlocked.Read(ref _lastRequestTicksUtc);
                if (lastTicks > 0)
                {
                    DateTime lastActivity = new DateTime(lastTicks, DateTimeKind.Utc);
                    if ((DateTime.UtcNow - lastActivity).TotalSeconds > MaxIdleSecondsAfterHandoff)
                    {
                        break;
                    }
                }
            }
        }

        private static bool IsProfileLocked(string profileDir)
        {
            string lockFile = Path.Combine(profileDir, "lockfile");
            return IsFileExclusivelyLocked(lockFile);
        }

        private static bool IsFileExclusivelyLocked(string path)
        {
            if (string.IsNullOrEmpty(path) || !File.Exists(path))
            {
                return false;
            }
            try
            {
                using (FileStream fs = new FileStream(path, FileMode.Open, FileAccess.ReadWrite, FileShare.None))
                {
                    return false;
                }
            }
            catch (IOException)
            {
                return true;
            }
            catch (UnauthorizedAccessException)
            {
                return true;
            }
            catch
            {
                return false;
            }
        }

        private static byte[] LoadEmbeddedBundleBytes()
        {
            Assembly asm = Assembly.GetExecutingAssembly();
            using (Stream resStream = asm.GetManifestResourceStream("WebBundle.zip"))
            {
                if (resStream == null)
                {
                    throw new InvalidOperationException("Eingebettetes Spielpaket (WebBundle.zip) wurde nicht gefunden.");
                }
                using (MemoryStream ms = new MemoryStream())
                {
                    resStream.CopyTo(ms);
                    return ms.ToArray();
                }
            }
        }

        private static string ComputeSha256Hex(byte[] data)
        {
            using (SHA256 sha = SHA256.Create())
            {
                return BitConverter.ToString(sha.ComputeHash(data)).Replace("-", "");
            }
        }

        private static string ExtractEmbeddedBundleIfChanged(string baseDir, out string shortHash)
        {
            byte[] zipBytes = LoadEmbeddedBundleBytes();
            string bundleHash = ComputeSha256Hex(zipBytes);
            shortHash = bundleHash.Length >= 16 ? bundleHash.Substring(0, 16) : bundleHash;

            string targetDir = Path.Combine(baseDir, "AppFiles_" + shortHash);
            string hashFile = Path.Combine(targetDir, ".bundle_hash");
            string indexPath = Path.Combine(targetDir, "index.html");

            if (File.Exists(hashFile) && File.Exists(indexPath))
            {
                try
                {
                    string existingHash = File.ReadAllText(hashFile).Trim();
                    if (string.Equals(existingHash, bundleHash, StringComparison.OrdinalIgnoreCase))
                    {
                        return targetDir;
                    }
                }
                catch
                {
                }
            }

            string tempDir = Path.Combine(baseDir, "AppFiles_tmp_" + Guid.NewGuid().ToString("N").Substring(0, 12));
            try
            {
                ExtractZipSafe(zipBytes, tempDir);
                File.WriteAllText(Path.Combine(tempDir, ".bundle_hash"), bundleHash, Encoding.ASCII);

                if (Directory.Exists(targetDir))
                {
                    try
                    {
                        Directory.Delete(targetDir, true);
                    }
                    catch
                    {
                        // Falls ein alter Virenscanner noch Dateien sperrt, direkt in tempDir bleiben.
                        return tempDir;
                    }
                }

                try
                {
                    Directory.Move(tempDir, targetDir);
                    return targetDir;
                }
                catch
                {
                    if (File.Exists(indexPath) && File.Exists(hashFile))
                    {
                        DeleteDirSafe(tempDir);
                        return targetDir;
                    }
                    return tempDir;
                }
            }
            catch
            {
                DeleteDirSafe(tempDir);
                throw;
            }
        }

        private static void ExtractZipSafe(byte[] zipBytes, string targetDir)
        {
            Directory.CreateDirectory(targetDir);
            string fullTarget = NormalizeDirWithSep(targetDir);

            using (MemoryStream ms = new MemoryStream(zipBytes))
            using (ZipArchive archive = new ZipArchive(ms, ZipArchiveMode.Read))
            {
                foreach (ZipArchiveEntry entry in archive.Entries)
                {
                    string normalizedName = entry.FullName.Replace('\\', '/').Replace('/', Path.DirectorySeparatorChar);
                    if (string.IsNullOrEmpty(normalizedName))
                    {
                        continue;
                    }

                    string destPath = Path.GetFullPath(Path.Combine(fullTarget, normalizedName));
                    if (!destPath.StartsWith(fullTarget, StringComparison.OrdinalIgnoreCase))
                    {
                        continue;
                    }

                    if (string.IsNullOrEmpty(entry.Name) || normalizedName.EndsWith(Path.DirectorySeparatorChar.ToString()))
                    {
                        Directory.CreateDirectory(destPath);
                        continue;
                    }

                    string parent = Path.GetDirectoryName(destPath);
                    if (!string.IsNullOrEmpty(parent))
                    {
                        Directory.CreateDirectory(parent);
                    }

                    using (Stream inStream = entry.Open())
                    using (FileStream outStream = File.Create(destPath))
                    {
                        inStream.CopyTo(outStream);
                    }
                }
            }

            if (!File.Exists(Path.Combine(targetDir, "index.html")))
            {
                throw new InvalidOperationException("index.html fehlt im entpackten Spielpaket.");
            }
        }

        private static void CleanupOldBundleDirs(string baseDir, string activeDir)
        {
            try
            {
                string activeFull = Path.GetFullPath(activeDir).TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
                string[] dirs = Directory.GetDirectories(baseDir, "AppFiles*");
                foreach (string dir in dirs)
                {
                    string dirFull = Path.GetFullPath(dir).TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
                    if (string.Equals(dirFull, activeFull, StringComparison.OrdinalIgnoreCase))
                    {
                        continue;
                    }
                    DeleteDirSafe(dirFull);
                }
            }
            catch
            {
            }
        }

        private static int StartTcpServer()
        {
            _shuttingDown = false;
            _connectionSemaphore = new Semaphore(MaxConcurrentConnections, MaxConcurrentConnections);
            Interlocked.Exchange(ref _lastRequestTicksUtc, DateTime.UtcNow.Ticks);
            Interlocked.Exchange(ref _requestCount, 0);

            TcpListener listener = new TcpListener(IPAddress.Loopback, 0);
            listener.Start(32);
            _listener = listener;
            return ((IPEndPoint)listener.LocalEndpoint).Port;
        }

        private static void StopTcpServer()
        {
            _shuttingDown = true;
            TcpListener listener = _listener;
            _listener = null;
            if (listener != null)
            {
                try
                {
                    listener.Stop();
                }
                catch
                {
                }
            }
        }

        private static void AcceptConnections()
        {
            while (!_shuttingDown)
            {
                TcpListener listener = _listener;
                if (listener == null)
                {
                    break;
                }

                TcpClient client = null;
                try
                {
                    client = listener.AcceptTcpClient();
                }
                catch
                {
                    break;
                }

                if (_shuttingDown)
                {
                    CloseClientSafe(client);
                    break;
                }

                bool acquired = false;
                try
                {
                    acquired = _connectionSemaphore.WaitOne(2000);
                }
                catch
                {
                    CloseClientSafe(client);
                    continue;
                }

                if (!acquired)
                {
                    CloseClientSafe(client);
                    continue;
                }

                TcpClient captured = client;
                ThreadPool.QueueUserWorkItem(delegate
                {
                    try
                    {
                        HandleClient(captured);
                    }
                    finally
                    {
                        CloseClientSafe(captured);
                        try
                        {
                            _connectionSemaphore.Release();
                        }
                        catch
                        {
                        }
                    }
                });
            }
        }

        private static void HandleClient(TcpClient client)
        {
            client.ReceiveTimeout = SocketTimeoutMs;
            client.SendTimeout = SocketTimeoutMs;
            client.NoDelay = true;

            using (NetworkStream stream = client.GetStream())
            {
                string requestLine;
                int statusOverride = ReadHttpRequestLine(stream, out requestLine);
                if (statusOverride != 0)
                {
                    SendEmptyResponse(stream, statusOverride, GetReasonPhrase(statusOverride), null);
                    return;
                }

                if (string.IsNullOrEmpty(requestLine))
                {
                    SendEmptyResponse(stream, 400, "Bad Request", null);
                    return;
                }

                string[] parts = requestLine.Split(' ');
                if (parts.Length < 2)
                {
                    SendEmptyResponse(stream, 400, "Bad Request", null);
                    return;
                }

                Interlocked.Exchange(ref _lastRequestTicksUtc, DateTime.UtcNow.Ticks);
                Interlocked.Increment(ref _requestCount);

                string method = parts[0].ToUpperInvariant();
                if (method == "OPTIONS")
                {
                    SendEmptyResponse(stream, 204, "No Content", "Allow: GET, HEAD, OPTIONS\r\n");
                    return;
                }
                if (method != "GET" && method != "HEAD")
                {
                    SendEmptyResponse(stream, 405, "Method Not Allowed", "Allow: GET, HEAD, OPTIONS\r\n");
                    return;
                }

                string target = parts[1];
                int qIndex = target.IndexOf('?');
                if (qIndex >= 0)
                {
                    target = target.Substring(0, qIndex);
                }
                int hashIndex = target.IndexOf('#');
                if (hashIndex >= 0)
                {
                    target = target.Substring(0, hashIndex);
                }

                string rawPath;
                try
                {
                    rawPath = Uri.UnescapeDataString(target);
                }
                catch
                {
                    SendEmptyResponse(stream, 400, "Bad Request", null);
                    return;
                }

                if (rawPath.IndexOf('\\') >= 0 || rawPath.IndexOf('\0') >= 0)
                {
                    SendEmptyResponse(stream, 400, "Bad Request", null);
                    return;
                }

                if (HasParentTraversalSegment(rawPath))
                {
                    SendEmptyResponse(stream, 400, "Bad Request", null);
                    return;
                }

                string relPath = rawPath.TrimStart('/');
                if (string.IsNullOrEmpty(relPath))
                {
                    relPath = "index.html";
                }

                string candidate = Path.GetFullPath(Path.Combine(_webRootWithSep, relPath.Replace('/', Path.DirectorySeparatorChar)));
                if (!candidate.StartsWith(_webRootWithSep, StringComparison.OrdinalIgnoreCase) || !File.Exists(candidate))
                {
                    string reqExt = Path.GetExtension(relPath);
                    if (relPath.StartsWith("artworks/", StringComparison.OrdinalIgnoreCase) ||
                        relPath.StartsWith("assets/", StringComparison.OrdinalIgnoreCase) ||
                        !string.IsNullOrEmpty(reqExt))
                    {
                        SendEmptyResponse(stream, 404, "Not Found", null);
                        return;
                    }
                    candidate = Path.Combine(_webRootWithSep, "index.html");
                    if (!File.Exists(candidate))
                    {
                        SendEmptyResponse(stream, 404, "Not Found", null);
                        return;
                    }
                }

                byte[] body = File.ReadAllBytes(candidate);
                string contentType = GetMimeType(Path.GetExtension(candidate));
                SendResponse(stream, 200, "OK", contentType, body, method != "HEAD");
            }
        }

        private static bool HasParentTraversalSegment(string path)
        {
            string[] segments = path.Split('/');
            for (int i = 0; i < segments.Length; i++)
            {
                if (segments[i] == "..")
                {
                    return true;
                }
            }
            return false;
        }

        private static int ReadHttpRequestLine(NetworkStream stream, out string requestLine)
        {
            requestLine = null;
            byte[] buffer = new byte[4096];
            using (MemoryStream headerStream = new MemoryStream())
            {
                int headerEnd = -1;
                while (headerEnd < 0)
                {
                    int read;
                    try
                    {
                        read = stream.Read(buffer, 0, buffer.Length);
                    }
                    catch
                    {
                        return 400;
                    }
                    if (read <= 0)
                    {
                        return 400;
                    }
                    if (headerStream.Length + read > MaxHeaderBytes)
                    {
                        return 431;
                    }
                    headerStream.Write(buffer, 0, read);
                    byte[] current = headerStream.ToArray();
                    headerEnd = FindHeaderEnd(current);
                }

                byte[] headerBytes = headerStream.ToArray();
                string rawHeaders = Encoding.ASCII.GetString(headerBytes, 0, headerEnd);
                int lineEnd = rawHeaders.IndexOf("\r\n", StringComparison.Ordinal);
                requestLine = lineEnd >= 0 ? rawHeaders.Substring(0, lineEnd) : rawHeaders;
                return 0;
            }
        }

        private static int FindHeaderEnd(byte[] data)
        {
            for (int i = 0; i <= data.Length - 4; i++)
            {
                if (data[i] == 13 && data[i + 1] == 10 && data[i + 2] == 13 && data[i + 3] == 10)
                {
                    return i;
                }
            }
            return -1;
        }

        private static string GetReasonPhrase(int statusCode)
        {
            switch (statusCode)
            {
                case 200: return "OK";
                case 204: return "No Content";
                case 400: return "Bad Request";
                case 404: return "Not Found";
                case 405: return "Method Not Allowed";
                case 431: return "Request Header Fields Too Large";
                default: return "Error";
            }
        }

        private static void SendEmptyResponse(NetworkStream stream, int statusCode, string reason, string extraHeaders)
        {
            StringBuilder sb = new StringBuilder();
            sb.AppendFormat("HTTP/1.1 {0} {1}\r\n", statusCode, reason);
            if (!string.IsNullOrEmpty(extraHeaders))
            {
                sb.Append(extraHeaders);
            }
            sb.Append("Content-Length: 0\r\n");
            sb.Append("X-Content-Type-Options: nosniff\r\n");
            sb.Append("Connection: close\r\n\r\n");
            byte[] headerBytes = Encoding.ASCII.GetBytes(sb.ToString());
            stream.Write(headerBytes, 0, headerBytes.Length);
        }

        private static void SendResponse(NetworkStream stream, int statusCode, string reason, string contentType, byte[] body, bool includeBody)
        {
            StringBuilder sb = new StringBuilder();
            sb.AppendFormat("HTTP/1.1 {0} {1}\r\n", statusCode, reason);
            sb.AppendFormat("Content-Type: {0}\r\n", contentType);
            sb.AppendFormat("Content-Length: {0}\r\n", body.Length);
            sb.Append("Cache-Control: no-cache\r\n");
            sb.Append("X-Content-Type-Options: nosniff\r\n");
            sb.Append("Connection: close\r\n\r\n");
            byte[] headerBytes = Encoding.ASCII.GetBytes(sb.ToString());
            stream.Write(headerBytes, 0, headerBytes.Length);
            if (includeBody && body.Length > 0)
            {
                stream.Write(body, 0, body.Length);
            }
        }

        private static int RunSelfTest(string reportPath)
        {
            string tempDir = Path.Combine(Path.GetTempPath(), "gz_selftest_" + Guid.NewGuid().ToString("N").Substring(0, 12));
            List<string> lines = new List<string>();
            try
            {
                byte[] zipBytes = LoadEmbeddedBundleBytes();
                string hash = ComputeSha256Hex(zipBytes);
                ExtractZipSafe(zipBytes, tempDir);
                _webRoot = tempDir;
                _webRootWithSep = NormalizeDirWithSep(tempDir);

                string indexPath = Path.Combine(tempDir, "index.html");
                if (!File.Exists(indexPath))
                {
                    throw new InvalidOperationException("index.html fehlt nach dem Entpacken.");
                }

                string assetsDir = Path.Combine(tempDir, "assets");
                int jsCount = 0;
                int cssCount = 0;
                if (Directory.Exists(assetsDir))
                {
                    jsCount = Directory.GetFiles(assetsDir, "*.js", SearchOption.AllDirectories).Length;
                    cssCount = Directory.GetFiles(assetsDir, "*.css", SearchOption.AllDirectories).Length;
                }
                if (jsCount == 0)
                {
                    throw new InvalidOperationException("Keine JavaScript-Bundles unter assets/ gefunden.");
                }

                int port = StartTcpServer();
                Thread serverThread = new Thread(AcceptConnections);
                serverThread.IsBackground = true;
                serverThread.Start();

                int getStatus;
                string getHeaders;
                string getBody;
                SendRawTestRequest(port, "GET /index.html HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n", out getStatus, out getHeaders, out getBody);
                if (getStatus != 200 || getHeaders.IndexOf("text/html", StringComparison.OrdinalIgnoreCase) < 0 || getBody.Length < 100)
                {
                    throw new InvalidOperationException("GET /index.html fehlgeschlagen (Status=" + getStatus + ", BodyLen=" + getBody.Length + ").");
                }

                int headStatus;
                string headHeaders;
                string headBody;
                SendRawTestRequest(port, "HEAD /index.html HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n", out headStatus, out headHeaders, out headBody);
                if (headStatus != 200 || headBody.Length != 0)
                {
                    throw new InvalidOperationException("HEAD /index.html fehlgeschlagen (Status=" + headStatus + ", BodyLen=" + headBody.Length + ").");
                }

                int postStatus;
                string dummyHeaders;
                string dummyBody;
                SendRawTestRequest(port, "POST /index.html HTTP/1.1\r\nHost: 127.0.0.1\r\nContent-Length: 0\r\nConnection: close\r\n\r\n", out postStatus, out dummyHeaders, out dummyBody);
                if (postStatus != 405)
                {
                    throw new InvalidOperationException("POST /index.html gab " + postStatus + " statt 405 zurueck.");
                }

                int travStatus;
                SendRawTestRequest(port, "GET /../windows/win.ini HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n", out travStatus, out dummyHeaders, out dummyBody);
                if (travStatus != 400 && travStatus != 404)
                {
                    throw new InvalidOperationException("Path-Traversal-Check gab " + travStatus + " zurueck.");
                }

                int missStatus;
                SendRawTestRequest(port, "GET /assets/nicht_vorhanden.js HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n", out missStatus, out dummyHeaders, out dummyBody);
                if (missStatus != 404)
                {
                    throw new InvalidOperationException("Missing-Asset-Check gab " + missStatus + " statt 404 zurueck.");
                }

                int spaStatus;
                SendRawTestRequest(port, "GET /simulation/runden-uebersicht HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n", out spaStatus, out dummyHeaders, out dummyBody);
                if (spaStatus != 200 || dummyBody.Length < 100)
                {
                    throw new InvalidOperationException("SPA-Fallback-Check fehlgeschlagen (Status=" + spaStatus + ").");
                }

                lines.Add("SELF-TEST OK");
                lines.Add("BundleSHA256=" + hash);
                lines.Add("BundleBytes=" + zipBytes.Length);
                lines.Add("AssetsJS=" + jsCount);
                lines.Add("AssetsCSS=" + cssCount);
                lines.Add("IndexBytes=" + Encoding.UTF8.GetByteCount(getBody));
                lines.Add("LoopbackPort=" + port);
                lines.Add("Checks=GET:200,HEAD:200,POST:405,Traversal:" + travStatus + ",MissingAsset:404,SPA:200");

                WriteReportSafe(reportPath, lines);
                return 0;
            }
            catch (Exception ex)
            {
                lines.Add("SELF-TEST FAILED: " + ex.Message);
                WriteReportSafe(reportPath, lines);
                return 1;
            }
            finally
            {
                StopTcpServer();
                DeleteDirSafe(tempDir);
            }
        }

        private static void SendRawTestRequest(int port, string rawRequest, out int statusCode, out string headers, out string body)
        {
            using (TcpClient client = new TcpClient())
            {
                client.ReceiveTimeout = SocketTimeoutMs;
                client.SendTimeout = SocketTimeoutMs;
                client.Connect(IPAddress.Loopback, port);
                using (NetworkStream stream = client.GetStream())
                {
                    byte[] reqBytes = Encoding.ASCII.GetBytes(rawRequest);
                    stream.Write(reqBytes, 0, reqBytes.Length);
                    using (MemoryStream ms = new MemoryStream())
                    {
                        byte[] buf = new byte[4096];
                        int read;
                        while ((read = stream.Read(buf, 0, buf.Length)) > 0)
                        {
                            ms.Write(buf, 0, read);
                        }
                        string full = Encoding.UTF8.GetString(ms.ToArray());
                        int split = full.IndexOf("\r\n\r\n", StringComparison.Ordinal);
                        if (split < 0)
                        {
                            throw new InvalidOperationException("Ungueltige HTTP-Antwort erhalten.");
                        }
                        headers = full.Substring(0, split);
                        body = full.Substring(split + 4);
                        int lineEnd = headers.IndexOf("\r\n", StringComparison.Ordinal);
                        string statusLine = lineEnd >= 0 ? headers.Substring(0, lineEnd) : headers;
                        string[] statusParts = statusLine.Split(' ');
                        if (statusParts.Length < 2 || !int.TryParse(statusParts[1], out statusCode))
                        {
                            throw new InvalidOperationException("HTTP-Statuszeile nicht lesbar: " + statusLine);
                        }
                    }
                }
            }
        }

        private static void WriteReportSafe(string reportPath, List<string> lines)
        {
            string text = string.Join(Environment.NewLine, lines.ToArray()) + Environment.NewLine;
            if (!string.IsNullOrEmpty(reportPath))
            {
                try
                {
                    string parent = Path.GetDirectoryName(reportPath);
                    if (!string.IsNullOrEmpty(parent))
                    {
                        Directory.CreateDirectory(parent);
                    }
                    File.WriteAllText(reportPath, text, Encoding.UTF8);
                }
                catch
                {
                }
            }
            try
            {
                Console.Write(text);
            }
            catch
            {
            }
        }

        private static string GetMimeType(string ext)
        {
            switch ((ext ?? "").ToLowerInvariant())
            {
                case ".html": return "text/html; charset=utf-8";
                case ".js":
                case ".mjs": return "application/javascript; charset=utf-8";
                case ".css": return "text/css; charset=utf-8";
                case ".png": return "image/png";
                case ".jpg":
                case ".jpeg": return "image/jpeg";
                case ".webp": return "image/webp";
                case ".svg": return "image/svg+xml";
                case ".json": return "application/json; charset=utf-8";
                case ".txt": return "text/plain; charset=utf-8";
                case ".woff": return "font/woff";
                case ".woff2": return "font/woff2";
                case ".ico": return "image/x-icon";
                case ".wasm": return "application/wasm";
                default: return "application/octet-stream";
            }
        }

        private static string FindAppBrowser()
        {
            string pf = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
            string pf86 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86);
            string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);

            string[] candidates = new string[]
            {
                Path.Combine(pf86, @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(pf, @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(local, @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(pf, @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(pf86, @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(local, @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(pf, @"BraveSoftware\Brave-Browser\Application\brave.exe"),
                Path.Combine(pf86, @"BraveSoftware\Brave-Browser\Application\brave.exe"),
                Path.Combine(local, @"BraveSoftware\Brave-Browser\Application\brave.exe")
            };

            for (int i = 0; i < candidates.Length; i++)
            {
                string path = candidates[i];
                if (!string.IsNullOrEmpty(path) && File.Exists(path))
                {
                    return path;
                }
            }
            return null;
        }

        private static string NormalizeDirWithSep(string path)
        {
            return Path.GetFullPath(path).TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar) + Path.DirectorySeparatorChar;
        }

        private static void WriteTextAtomic(string path, string content)
        {
            string tempPath = path + ".tmp";
            File.WriteAllText(tempPath, content, Encoding.ASCII);
            if (File.Exists(path))
            {
                File.Delete(path);
            }
            File.Move(tempPath, path);
        }

        private static void WriteErrorLog(string logPath, Exception ex)
        {
            if (string.IsNullOrEmpty(logPath) || ex == null)
            {
                return;
            }
            try
            {
                string entry = "[" + DateTime.UtcNow.ToString("u") + "] " + ex.ToString() + Environment.NewLine + Environment.NewLine;
                File.AppendAllText(logPath, entry, Encoding.UTF8);
            }
            catch
            {
            }
        }

        private static void CloseClientSafe(TcpClient client)
        {
            if (client != null)
            {
                try
                {
                    client.Close();
                }
                catch
                {
                }
            }
        }

        private static void DeleteFileSafe(string path)
        {
            try
            {
                if (!string.IsNullOrEmpty(path) && File.Exists(path))
                {
                    File.Delete(path);
                }
            }
            catch
            {
            }
        }

        private static void DeleteDirSafe(string path)
        {
            try
            {
                if (!string.IsNullOrEmpty(path) && Directory.Exists(path))
                {
                    Directory.Delete(path, true);
                }
            }
            catch
            {
            }
        }
    }
}
