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

        [STAThread]
        private static void Main()
        {
            try
            {
                string localApp = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
                string baseDir = Path.Combine(localApp, "GenerationZukunft");
                _webRoot = Path.Combine(baseDir, "AppFiles");
                string profileDir = Path.Combine(baseDir, "BrowserProfile");

                ExtractEmbeddedBundle(_webRoot);
                Directory.CreateDirectory(profileDir);

                int port = StartHttpServer();
                string url = string.Format("http://127.0.0.1:{0}/index.html", port);

                Thread serverThread = new Thread(ServeRequests);
                serverThread.IsBackground = true;
                serverThread.Start();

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
                        if (proc != null)
                        {
                            proc.WaitForExit();
                        }
                    }
                }
                else
                {
                    Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
                    Thread.Sleep(TimeSpan.FromMinutes(180));
                }

                if (_listener != null && _listener.IsListening)
                {
                    _listener.Stop();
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

        private static void ExtractEmbeddedBundle(string targetDir)
        {
            Directory.CreateDirectory(targetDir);
            string fullTarget = Path.GetFullPath(targetDir).TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar) + Path.DirectorySeparatorChar;
            Assembly asm = Assembly.GetExecutingAssembly();
            using (Stream resStream = asm.GetManifestResourceStream("WebBundle.zip"))
            {
                if (resStream == null)
                {
                    throw new InvalidOperationException("Eingebettetes Spielpaket wurde nicht gefunden.");
                }
                using (ZipArchive archive = new ZipArchive(resStream, ZipArchiveMode.Read))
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
            }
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
                    string reqPath = Uri.UnescapeDataString(ctx.Request.Url.AbsolutePath).TrimStart('/');
                    if (string.IsNullOrEmpty(reqPath))
                    {
                        reqPath = "index.html";
                    }
                    string rel = reqPath.Replace('/', Path.DirectorySeparatorChar);
                    string candidate = Path.GetFullPath(Path.Combine(fullRoot, rel));
                    if (!candidate.StartsWith(fullRoot, StringComparison.OrdinalIgnoreCase) || !File.Exists(candidate))
                    {
                        if (reqPath.StartsWith("artworks/", StringComparison.OrdinalIgnoreCase) ||
                            reqPath.StartsWith("assets/", StringComparison.OrdinalIgnoreCase))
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
                    ctx.Response.OutputStream.Write(data, 0, data.Length);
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
