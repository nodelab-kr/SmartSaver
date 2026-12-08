using System;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

namespace SmartSaver
{
    public static class EmbeddedRuntime
    {
        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        private static extern bool SetDllDirectory(string lpPathName);

        public static string RuntimeDir { get; private set; }
        public static string WebDir { get; private set; }

        private static bool _initialized;

        public static void EnsureExtracted()
        {
            if (_initialized) return;
            _initialized = true;

            Assembly asm = Assembly.GetExecutingAssembly();
            Stream zipStream = asm.GetManifestResourceStream("SmartSaverPayload.zip");
            if (zipStream == null)
            {
                // Non-embedded fallback (e.g., dev build with adjacent DLLs & web folder)
                return;
            }

            string versionHash = ReadEmbeddedVersion(asm);
            string baseRuntimeRoot = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "SmartSaver",
                "runtime"
            );
            string targetDir = Path.Combine(baseRuntimeRoot, versionHash);
            string readyMarker = Path.Combine(targetDir, ".ready");

            using (Mutex mutex = new Mutex(false, "Local\\SmartSaver_ExtractRuntime_v1"))
            {
                bool acquired = false;
                try
                {
                    try
                    {
                        acquired = mutex.WaitOne(TimeSpan.FromSeconds(30));
                    }
                    catch (AbandonedMutexException)
                    {
                        acquired = true;
                    }

                    if (!IsRuntimeReady(targetDir, readyMarker))
                    {
                        Directory.CreateDirectory(baseRuntimeRoot);
                        string tempDir = Path.Combine(baseRuntimeRoot, "tmp_" + Guid.NewGuid().ToString("N"));
                        Directory.CreateDirectory(tempDir);

                        try
                        {
                            using (zipStream)
                            using (ZipArchive archive = new ZipArchive(zipStream, ZipArchiveMode.Read))
                            {
                                foreach (ZipArchiveEntry entry in archive.Entries)
                                {
                                    if (string.IsNullOrEmpty(entry.Name))
                                    {
                                        string dirOnly = Path.Combine(tempDir, entry.FullName.Replace('/', Path.DirectorySeparatorChar));
                                        Directory.CreateDirectory(dirOnly);
                                        continue;
                                    }

                                    string destPath = Path.Combine(tempDir, entry.FullName.Replace('/', Path.DirectorySeparatorChar));
                                    string destDir = Path.GetDirectoryName(destPath);
                                    if (!string.IsNullOrEmpty(destDir) && !Directory.Exists(destDir))
                                    {
                                        Directory.CreateDirectory(destDir);
                                    }
                                    entry.ExtractToFile(destPath, true);
                                }
                            }

                            File.WriteAllText(Path.Combine(tempDir, ".ready"), versionHash, new UTF8Encoding(false));

                            if (Directory.Exists(targetDir))
                            {
                                try { Directory.Delete(targetDir, true); } catch { }
                            }

                            if (!Directory.Exists(targetDir))
                            {
                                Directory.Move(tempDir, targetDir);
                            }
                            else
                            {
                                CopyDirectoryOverwrite(tempDir, targetDir);
                                try { Directory.Delete(tempDir, true); } catch { }
                            }
                        }
                        catch
                        {
                            try { if (Directory.Exists(tempDir)) Directory.Delete(tempDir, true); } catch { }
                            throw;
                        }

                        CleanupOldRuntimeDirs(baseRuntimeRoot, versionHash);
                    }
                    else
                    {
                        zipStream.Dispose();
                    }
                }
                finally
                {
                    if (acquired)
                    {
                        try { mutex.ReleaseMutex(); } catch { }
                    }
                }
            }

            RuntimeDir = targetDir;
            WebDir = Path.Combine(targetDir, "web");

            try { SetDllDirectory(targetDir); } catch { }

            AppDomain.CurrentDomain.AssemblyResolve += delegate(object sender, ResolveEventArgs args)
            {
                try
                {
                    string simpleName = new AssemblyName(args.Name).Name;
                    string candidate = Path.Combine(targetDir, simpleName + ".dll");
                    if (File.Exists(candidate))
                    {
                        return Assembly.LoadFrom(candidate);
                    }
                }
                catch { }
                return null;
            };
        }

        private static string ReadEmbeddedVersion(Assembly asm)
        {
            try
            {
                using (Stream verStream = asm.GetManifestResourceStream("SmartSaverPayload.ver"))
                {
                    if (verStream != null)
                    {
                        using (StreamReader reader = new StreamReader(verStream, Encoding.UTF8))
                        {
                            string v = (reader.ReadToEnd() ?? "").Trim();
                            if (!string.IsNullOrEmpty(v)) return v;
                        }
                    }
                }
            }
            catch { }
            return "default";
        }

        private static bool IsRuntimeReady(string targetDir, string readyMarker)
        {
            return File.Exists(readyMarker)
                && File.Exists(Path.Combine(targetDir, "Microsoft.Web.WebView2.Core.dll"))
                && File.Exists(Path.Combine(targetDir, "Microsoft.Web.WebView2.WinForms.dll"))
                && File.Exists(Path.Combine(targetDir, "WebView2Loader.dll"))
                && File.Exists(Path.Combine(targetDir, "web", "index.html"));
        }

        private static void CopyDirectoryOverwrite(string sourceDir, string destDir)
        {
            Directory.CreateDirectory(destDir);
            foreach (string file in Directory.GetFiles(sourceDir))
            {
                string destFile = Path.Combine(destDir, Path.GetFileName(file));
                File.Copy(file, destFile, true);
            }
            foreach (string subDir in Directory.GetDirectories(sourceDir))
            {
                CopyDirectoryOverwrite(subDir, Path.Combine(destDir, Path.GetFileName(subDir)));
            }
        }

        private static void CleanupOldRuntimeDirs(string baseRuntimeRoot, string keepName)
        {
            try
            {
                foreach (string dir in Directory.GetDirectories(baseRuntimeRoot))
                {
                    string name = Path.GetFileName(dir);
                    if (!string.Equals(name, keepName, StringComparison.OrdinalIgnoreCase))
                    {
                        try { Directory.Delete(dir, true); } catch { }
                    }
                }
            }
            catch { }
        }
    }
}
