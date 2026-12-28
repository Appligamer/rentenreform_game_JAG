using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;

namespace GenerationZukunftApp
{
    internal static class Program
    {
        private static string _webRoot;
        private static HttpListener _listener;
        private const string InstanceMutexName = @"Local\GenerationZukunft_AppInstance";

        [STAThread]
        private static void Main()
        {
            bool createdNew = false;
            using (Mutex instanceMutex = new Mutex(true, InstanceMutexName, out createdNew))
            {
                try
                {
                    string localApp = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
                    string baseDir = Path.Combine(localApp, "GenerationZukunft");
                    _webRoot = Path.Combine(baseDir, "AppFiles");
                    string profileDir = Path.Combine(baseDir, "BrowserProfile");
                    string portFile = Path.Combine(baseDir, "active_port.txt");

                    if (!createdNew)
                    {
                        string existingPort = null;
                        if (File.Exists(portFile))
                        {
                            existingPort = File.ReadAllText(portFile).Trim();
                        }
                        int parsedPort;
                        if (int.TryParse(existingPort, out parsedPort) && parsedPort > 0)
                        {
                            string existingUrl = string.Format("http://127.0.0.1:{0}/index.html", parsedPort);
                            OpenBrowserWindow(existingUrl, profileDir, false);
                        }
                        return;
                    }

                    ExtractEmbeddedBundleIfChanged(_webRoot);
                    Directory.CreateDirectory(profileDir);

                    int port = StartHttpServer();
                    File.WriteAllText(portFile, port.ToString());
                    string url = string.Format("http://127.0.0.1:{0}/index.html", port);

                    Thread serverThread = new Thread(ServeRequests);
                    serverThread.IsBackground = true;
                    serverThread.Start();

                    OpenBrowserWindow(url, profileDir, true);

                    if (_listener != null && _listener.IsListening)
                    {
                        _listener.Stop();
                    }
                    try
                    {
                        if (File.Exists(portFile))
                        {
                            File.Delete(portFile);
                        }
                    }
                    catch
                    {
                    }
                }
                catch (Exception ex)
                {
                    MessageBox.Show(
                        "Fehler beim Starten von Generation Zukunft:\n\n" + ex.Message,
                        "Generation Zukunft",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Error
                    );
                }
            }
        }

        private static void OpenBrowserWindow(string url, string profileDir, bool waitForExit)
        {
            string browser = FindAppBrowser();
            if (!string.IsNullOrEmpty(browser))
            {
                ProcessStartInfo psi = new ProcessStartInfo();
                psi.FileName = browser;
                psi.Arguments = string.Format(
                    "--app={0} \"--user-data-dir={1}\" --window-size=1280,840 --no-first-run",
                    url,
                    profileDir
                );
                psi.UseShellExecute = false;
                using (Process proc = Process.Start(psi))
                {
                    if (waitForExit && proc != null)
                    {
                        proc.WaitForExit();
                    }
                }
            }
            else
            {
                Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
                if (waitForExit)
                {
                    Thread.Sleep(TimeSpan.FromMinutes(180));
                }
            }
        }

        private static void ExtractEmbeddedBundleIfChanged(string targetDir)
        {
            Assembly asm = Assembly.GetExecutingAssembly();
            byte[] zipBytes;
            using (Stream resStream = asm.GetManifestResourceStream("WebBundle.zip"))
            {
                if (resStream == null)
                {
                    throw new InvalidOperationException("Eingebettetes Spielpaket wurde nicht gefunden.");
                }
                using (MemoryStream ms = new MemoryStream())
                {
                    resStream.CopyTo(ms);
                    zipBytes = ms.ToArray();
                }
            }

            string bundleHash;
            using (System.Security.Cryptography.SHA256 sha = System.Security.Cryptography.SHA256.Create())
            {
                bundleHash = BitConverter.ToString(sha.ComputeHash(zipBytes)).Replace("-", "");
            }

            string hashFile = Path.Combine(targetDir, ".bundle_hash");
            if (File.Exists(hashFile) && File.Exists(Path.Combine(targetDir, "index.html")))
            {
                string currentHash = File.ReadAllText(hashFile).Trim();
                if (string.Equals(currentHash, bundleHash, StringComparison.OrdinalIgnoreCase))
                {
                    return;
                }
            }

            if (Directory.Exists(targetDir))
            {
                Directory.Delete(targetDir, true);
            }
            Directory.CreateDirectory(targetDir);

            string fullTarget = Path.GetFullPath(targetDir).TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar) + Path.DirectorySeparatorChar;
            using (MemoryStream ms = new MemoryStream(zipBytes))
            using (ZipArchive archive = new ZipArchive(ms, ZipArchiveMode.Read))
            {
                foreach (ZipArchiveEntry entry in archive.Entries)
                {
                    string relPath = entry.FullName.Replace('/', Path.DirectorySeparatorChar);
                    string destPath = Path.GetFullPath(Path.Combine(fullTarget, relPath));
                    if (!destPath.StartsWith(fullTarget, StringComparison.OrdinalIgnoreCase))
                    {
                        continue;
                    }
                    if (string.IsNullOrEmpty(entry.Name))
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

            File.WriteAllText(hashFile, bundleHash);
        }

        private static int StartHttpServer()
        {
            for (int port = 41735; port <= 41760; port++)
            {
                try
                {
                    HttpListener listener = new HttpListener();
                    listener.Prefixes.Add(string.Format("http://127.0.0.1:{0}/", port));
                    listener.Start();
                    _listener = listener;
                    return port;
                }
                catch
                {
                }
            }
            throw new InvalidOperationException("Kein lokaler Port zwischen 41735 und 41760 verfuegbar.");
        }

        private static void ServeRequests()
        {
            string fullRoot = Path.GetFullPath(_webRoot).TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar) + Path.DirectorySeparatorChar;
            while (_listener != null && _listener.IsListening)
            {
                HttpListenerContext ctx = null;
                try
                {
                    ctx = _listener.GetContext();
                }
                catch
                {
                    break;
                }

                try
                {
                    string method = (ctx.Request.HttpMethod ?? "GET").ToUpperInvariant();
                    if (method != "GET" && method != "HEAD")
                    {
                        ctx.Response.StatusCode = 405;
                        ctx.Response.Headers["Allow"] = "GET, HEAD";
                        ctx.Response.Close();
                        continue;
                    }

                    string reqPath;
                    try
                    {
                        reqPath = Uri.UnescapeDataString(ctx.Request.Url.AbsolutePath).TrimStart('/');
                    }
                    catch
                    {
                        ctx.Response.StatusCode = 400;
                        ctx.Response.Close();
                        continue;
                    }

                    if (reqPath.IndexOf('\\') >= 0 || reqPath.IndexOf('\0') >= 0)
                    {
                        ctx.Response.StatusCode = 400;
                        ctx.Response.Close();
                        continue;
                    }

                    if (string.IsNullOrEmpty(reqPath))
                    {
                        reqPath = "index.html";
                    }
                    string rel = reqPath.Replace('/', Path.DirectorySeparatorChar);
                    string candidate = Path.GetFullPath(Path.Combine(fullRoot, rel));
                    if (!candidate.StartsWith(fullRoot, StringComparison.OrdinalIgnoreCase) || !File.Exists(candidate))
                    {
                        string reqExt = Path.GetExtension(reqPath);
                        if (reqPath.StartsWith("artworks/", StringComparison.OrdinalIgnoreCase) ||
                            reqPath.StartsWith("assets/", StringComparison.OrdinalIgnoreCase) ||
                            !string.IsNullOrEmpty(reqExt))
                        {
                            ctx.Response.StatusCode = 404;
                            ctx.Response.Close();
                            continue;
                        }
                        candidate = Path.Combine(fullRoot, "index.html");
                    }

                    ctx.Response.ContentType = GetMimeType(Path.GetExtension(candidate));
                    ctx.Response.Headers["Cache-Control"] = "no-cache";
                    byte[] data = File.ReadAllBytes(candidate);
                    ctx.Response.ContentLength64 = data.Length;
                    if (method != "HEAD")
                    {
                        ctx.Response.OutputStream.Write(data, 0, data.Length);
                    }
                    ctx.Response.Close();
                }
                catch
                {
                    try
                    {
                        if (ctx != null)
                        {
                            ctx.Response.Abort();
                        }
                    }
                    catch
                    {
                    }
                }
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
                case ".woff": return "font/woff";
                case ".woff2": return "font/woff2";
                case ".ico": return "image/x-icon";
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
                Path.Combine(local, @"Google\Chrome\Application\chrome.exe")
            };

            foreach (string path in candidates)
            {
                if (!string.IsNullOrEmpty(path) && File.Exists(path))
                {
                    return path;
                }
            }
            return null;
        }
    }
}
