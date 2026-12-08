using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

namespace SmartSaver
{
    static class Program
    {
        private const string ActiveMutexName = "Local\\SmartSaver_ActiveInstance_v1";
        private const string ManualMutexName = "Local\\SmartSaver_ManualInstance_v1";
        private const string LockModeMutexName = "Local\\SmartSaver_LockMode_v1";
        private const string HandoffEventName = "Local\\SmartSaver_HandoffToScr_v1";

        [DllImport("user32.dll")]
        private static extern bool SetProcessDPIAware();

        [DllImport("user32.dll", SetLastError = true)]
        private static extern bool LockWorkStation();

        [DllImport("user32.dll", SetLastError = true)]
        private static extern bool SystemParametersInfo(uint uiAction, uint uiParam, IntPtr pvParam, uint fWinIni);

        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        private static extern bool CreateHardLink(string lpFileName, string lpExistingFileName, IntPtr lpSecurityAttributes);

        private static Mutex _singleInstanceMutex;

        [STAThread]
        static void Main(string[] args)
        {
            try { SetProcessDPIAware(); } catch { }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            // Handle lightweight install/uninstall CLI before extracting WebView2 runtime
            for (int i = 0; i < args.Length; i++)
            {
                string low = (args[i] ?? "").Trim().ToLowerInvariant();
                if (low == "--install" || low == "/install")
                {
                    string msg;
                    bool ok = InstallCore(out msg);
                    MessageBox.Show(msg, ok ? "스마트세이버 설치 완료" : "스마트세이버", MessageBoxButtons.OK, ok ? MessageBoxIcon.Information : MessageBoxIcon.Error);
                    return;
                }
                if (low == "--uninstall" || low == "/uninstall")
                {
                    string msg;
                    bool ok = UninstallCore(false, out msg);
                    MessageBox.Show(msg, ok ? "스마트세이버 제거 완료" : "스마트세이버", MessageBoxButtons.OK, ok ? MessageBoxIcon.Information : MessageBoxIcon.Error);
                    return;
                }
            }

            try
            {
                EmbeddedRuntime.EnsureExtracted();
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "스마트세이버 런타임을 준비하는 중 오류가 발생했습니다.\n\n" + ex.Message,
                    "스마트세이버",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return;
            }

            RunMain(args);
        }

        [MethodImpl(MethodImplOptions.NoInlining)]
        private static void RunMain(string[] args)
        {
            string exePath = Application.ExecutablePath ?? "";
            string exeExt = Path.GetExtension(exePath) ?? "";
            string exeName = Path.GetFileNameWithoutExtension(exePath) ?? "";
            bool isScr = exeExt.Equals(".scr", StringComparison.OrdinalIgnoreCase);
            bool lockOnExit = exeName.EndsWith("Lock", StringComparison.OrdinalIgnoreCase);

            // Default when double-clicked with no args:
            // - SmartSaver.exe -> Settings & Launcher UI (portable standalone friendly)
            // - SmartSaver.scr or SmartSaverLock.exe -> Run screensaver directly
            string mode = (isScr || lockOnExit) ? "s" : "c";
            IntPtr previewHandle = IntPtr.Zero;
            string testMood = "";

            for (int i = 0; i < args.Length; i++)
            {
                string raw = (args[i] ?? "").Trim();
                if (raw.StartsWith("--mood=", StringComparison.OrdinalIgnoreCase))
                {
                    testMood = raw.Substring(7).Trim();
                    continue;
                }

                string lower = raw.ToLowerInvariant();
                if (lower == "--lock" || lower == "/lock" || lower == "-lock")
                {
                    lockOnExit = true;
                    mode = "s";
                    continue;
                }
                if (lower == "--settings" || lower.StartsWith("/c") || lower.StartsWith("-c"))
                {
                    mode = "c";
                }
                else if (lower == "--preview" || lower.StartsWith("/s") || lower.StartsWith("-s"))
                {
                    mode = "s";
                }
                else if (lower.StartsWith("/p") || lower.StartsWith("-p"))
                {
                    mode = "p";
                    string handlePart = "";
                    if (lower.Length > 3 && (lower[2] == ':' || lower[2] == ' '))
                    {
                        handlePart = raw.Substring(3).Trim();
                    }
                    else if (i + 1 < args.Length)
                    {
                        handlePart = args[++i].Trim();
                    }

                    long hVal;
                    if (long.TryParse(handlePart, out hVal))
                    {
                        previewHandle = new IntPtr(hVal);
                    }
                }
            }

            if (mode == "c")
            {
                Application.Run(new SettingsForm());
            }
            else if (mode == "p")
            {
                if (previewHandle == IntPtr.Zero)
                {
                    return;
                }
                Application.Run(new PreviewForm(previewHandle));
            }
            else
            {
                RunScreenSaver(testMood, lockOnExit, isScr);
            }
        }

        public static bool IsInstalled()
        {
            try
            {
                using (RegistryKey key = Registry.CurrentUser.OpenSubKey(@"Control Panel\Desktop", false))
                {
                    if (key == null) return false;
                    string cur = Convert.ToString(key.GetValue("SCRNSAVE.EXE") ?? "");
                    string active = Convert.ToString(key.GetValue("ScreenSaveActive") ?? "");
                    return cur.IndexOf("SmartSaver", StringComparison.OrdinalIgnoreCase) >= 0
                        && active == "1"
                        && File.Exists(cur);
                }
            }
            catch
            {
                return false;
            }
        }

        public static bool InstallCore(out string message)
        {
            try
            {
                string srcExe = Application.ExecutablePath;
                string installDir = AppConfig.GetAppDataDir();
                string scrPath = Path.Combine(installDir, "SmartSaver.scr");
                string lockExePath = Path.Combine(installDir, "SmartSaverLock.exe");

                // Clean up legacy loose files from old multi-file versions
                string[] legacyItems = { "Microsoft.Web.WebView2.Core.dll", "Microsoft.Web.WebView2.WinForms.dll", "WebView2Loader.dll", "web" };
                foreach (string item in legacyItems)
                {
                    string lp = Path.Combine(installDir, item);
                    try
                    {
                        if (File.Exists(lp)) File.Delete(lp);
                        else if (Directory.Exists(lp)) Directory.Delete(lp, true);
                    }
                    catch { }
                }

                if (!string.Equals(Path.GetFullPath(srcExe), Path.GetFullPath(scrPath), StringComparison.OrdinalIgnoreCase))
                {
                    File.Copy(srcExe, scrPath, true);
                }

                if (!string.Equals(Path.GetFullPath(srcExe), Path.GetFullPath(lockExePath), StringComparison.OrdinalIgnoreCase))
                {
                    try { if (File.Exists(lockExePath)) File.Delete(lockExePath); } catch { }
                    if (!CreateHardLink(lockExePath, scrPath, IntPtr.Zero))
                    {
                        File.Copy(scrPath, lockExePath, true);
                    }
                }

                using (RegistryKey key = Registry.CurrentUser.OpenSubKey(@"Control Panel\Desktop", true))
                {
                    if (key != null)
                    {
                        key.SetValue("SCRNSAVE.EXE", scrPath, RegistryValueKind.String);
                        key.SetValue("ScreenSaveActive", "1", RegistryValueKind.String);
                        key.SetValue("ScreenSaverIsSecure", "1", RegistryValueKind.String);
                        object timeout = key.GetValue("ScreenSaveTimeOut");
                        int tVal = 0;
                        if (timeout == null || !int.TryParse(Convert.ToString(timeout), out tVal) || tVal <= 0)
                        {
                            key.SetValue("ScreenSaveTimeOut", "300", RegistryValueKind.String);
                        }
                    }
                }

                // SPI_SETSCREENSAVEACTIVE = 0x0011, SPIF_UPDATEINIFILE | SPIF_SENDCHANGE = 3
                SystemParametersInfo(0x0011, 1, IntPtr.Zero, 3);

                // Create Desktop shortcut (Ctrl + Alt + 0)
                string desktop = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
                string lnkPath = Path.Combine(desktop, "스마트세이버 실행.lnk");
                Type shellType = Type.GetTypeFromProgID("WScript.Shell");
                if (shellType != null)
                {
                    object shell = Activator.CreateInstance(shellType);
                    object shortcut = shellType.InvokeMember("CreateShortcut", System.Reflection.BindingFlags.InvokeMethod, null, shell, new object[] { lnkPath });
                    Type scType = shortcut.GetType();
                    scType.InvokeMember("TargetPath", System.Reflection.BindingFlags.SetProperty, null, shortcut, new object[] { lockExePath });
                    scType.InvokeMember("Arguments", System.Reflection.BindingFlags.SetProperty, null, shortcut, new object[] { "/s --lock" });
                    scType.InvokeMember("Hotkey", System.Reflection.BindingFlags.SetProperty, null, shortcut, new object[] { "CTRL+ALT+0" });
                    scType.InvokeMember("WorkingDirectory", System.Reflection.BindingFlags.SetProperty, null, shortcut, new object[] { installDir });
                    scType.InvokeMember("Description", System.Reflection.BindingFlags.SetProperty, null, shortcut, new object[] { "스마트세이버 즉시 실행 (해제 시 Windows 자동 잠금, 단축키: Ctrl+Alt+0)" });
                    scType.InvokeMember("Save", System.Reflection.BindingFlags.InvokeMethod, null, shortcut, null);
                }

                message = "윈도우 화면 보호기 등록 완료! (Ctrl+Alt+0 즉시 잠금 단축키 생성됨)";
                return true;
            }
            catch (Exception ex)
            {
                message = "설치 중 오류: " + ex.Message;
                return false;
            }
        }

        public static bool UninstallCore(bool keepRunningRuntime, out string message)
        {
            try
            {
                using (RegistryKey key = Registry.CurrentUser.OpenSubKey(@"Control Panel\Desktop", true))
                {
                    if (key != null)
                    {
                        string cur = Convert.ToString(key.GetValue("SCRNSAVE.EXE") ?? "");
                        if (cur.IndexOf("SmartSaver", StringComparison.OrdinalIgnoreCase) >= 0)
                        {
                            try { key.DeleteValue("SCRNSAVE.EXE", false); } catch { }
                            key.SetValue("ScreenSaveActive", "0", RegistryValueKind.String);
                        }
                    }
                }
                SystemParametersInfo(0x0011, 0, IntPtr.Zero, 3);

                string desktop = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
                string lnkPath = Path.Combine(desktop, "스마트세이버 실행.lnk");
                if (File.Exists(lnkPath))
                {
                    try { File.Delete(lnkPath); } catch { }
                }

                string installDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "SmartSaver"
                );
                if (Directory.Exists(installDir))
                {
                    if (keepRunningRuntime)
                    {
                        // Running inside SettingsForm: remove installed executables while keeping live runtime/cache intact
                        string scrPath = Path.Combine(installDir, "SmartSaver.scr");
                        string lockExePath = Path.Combine(installDir, "SmartSaverLock.exe");
                        try { if (File.Exists(lockExePath)) File.Delete(lockExePath); } catch { }
                        try { if (File.Exists(scrPath)) File.Delete(scrPath); } catch { }
                    }
                    else
                    {
                        try { Directory.Delete(installDir, true); } catch { }
                    }
                }

                message = "윈도우 화면 보호기 등록 및 단축키가 해제되었습니다.";
                return true;
            }
            catch (Exception ex)
            {
                message = "해제 중 오류: " + ex.Message;
                return false;
            }
        }

        private static int PickRandomPokemonId()
        {
            byte[] buf = new byte[4];
            using (RandomNumberGenerator rng = RandomNumberGenerator.Create())
            {
                rng.GetBytes(buf);
            }
            uint val = BitConverter.ToUInt32(buf, 0);
            return (int)(val % 151u) + 1;
        }

        private static int PickRandomSeed()
        {
            byte[] buf = new byte[4];
            using (RandomNumberGenerator rng = RandomNumberGenerator.Create())
            {
                rng.GetBytes(buf);
            }
            uint val = BitConverter.ToUInt32(buf, 0);
            return (int)(val % 1000000u) + 1;
        }

        private static bool IsNamedMutexActive(string name)
        {
            try
            {
                using (Mutex m = Mutex.OpenExisting(name))
                {
                    return true;
                }
            }
            catch
            {
                return false;
            }
        }

        private static void SignalHandoffEvent()
        {
            try
            {
                using (EventWaitHandle ev = EventWaitHandle.OpenExisting(HandoffEventName))
                {
                    ev.Set();
                }
            }
            catch { }
        }

        public static void RunScreenSaver(string testMood, bool lockOnExit, bool isScr)
        {
            bool createdNew = false;
            _singleInstanceMutex = new Mutex(true, ActiveMutexName, out createdNew);
            bool ownsActiveMutex = createdNew;

            if (!ownsActiveMutex)
            {
                try
                {
                    ownsActiveMutex = _singleInstanceMutex.WaitOne(0);
                }
                catch (AbandonedMutexException)
                {
                    ownsActiveMutex = true;
                }
            }

            if (!ownsActiveMutex)
            {
                if (isScr && IsNamedMutexActive(ManualMutexName))
                {
                    // Windows launched SmartSaver.scr while a manual instance (e.g. Ctrl+Alt+0) is running.
                    // Inherit lock-on-exit intent and hand off smoothly so .scr stays alive and Windows
                    // does NOT fire immediate StopScreenSaver (which resets the display-off idle timer).
                    if (IsNamedMutexActive(LockModeMutexName))
                    {
                        lockOnExit = true;
                    }

                    SignalHandoffEvent();

                    try
                    {
                        ownsActiveMutex = _singleInstanceMutex.WaitOne(4000);
                    }
                    catch (AbandonedMutexException)
                    {
                        ownsActiveMutex = true;
                    }
                }

                if (!ownsActiveMutex)
                {
                    try { _singleInstanceMutex.Dispose(); } catch { }
                    _singleInstanceMutex = null;
                    return;
                }
            }

            Mutex manualMutex = null;
            Mutex lockModeMutex = null;
            EventWaitHandle handoffEvent = null;
            RegisteredWaitHandle handoffWaitReg = null;
            bool suppressLockOnExit = false;
            bool lockedAlready = false;

            Action triggerLockIfNeeded = delegate
            {
                if (lockOnExit && !lockedAlready && !suppressLockOnExit)
                {
                    lockedAlready = true;
                    try { LockWorkStation(); } catch { }
                }
            };

            try
            {
                if (!isScr)
                {
                    bool manualCreated;
                    manualMutex = new Mutex(true, ManualMutexName, out manualCreated);
                    if (lockOnExit)
                    {
                        bool lockCreated;
                        lockModeMutex = new Mutex(true, LockModeMutexName, out lockCreated);
                    }
                    handoffEvent = new EventWaitHandle(false, EventResetMode.ManualReset, HandoffEventName);
                    try { handoffEvent.Reset(); } catch { }
                }

                AppConfig config = AppConfig.Load();
                int sessionPokemonId = (config.characterMode == "random") ? PickRandomPokemonId() : 0;
                int sessionBgSeed = PickRandomSeed();
                Screen[] screens = Screen.AllScreens;
                List<ScreenSaverForm> forms = new List<ScreenSaverForm>();
                ScreenSaverForm primaryForm = null;

                foreach (Screen screen in screens)
                {
                    bool isPrimary = screen.Primary;
                    string role = isPrimary ? "primary" : config.secondaryMode;
                    ScreenSaverForm form = new ScreenSaverForm(screen, config, role, isPrimary, testMood, lockOnExit, sessionPokemonId, sessionBgSeed);
                    forms.Add(form);
                    if (isPrimary)
                    {
                        primaryForm = form;
                    }
                }

                if (primaryForm == null && forms.Count > 0)
                {
                    primaryForm = forms[0];
                }

                // Wire coordinated exit across all monitors
                EventHandler exitAll = delegate(object s, EventArgs e)
                {
                    // Lock immediately BEFORE closing forms so desktop doesn't flash behind
                    triggerLockIfNeeded();

                    foreach (ScreenSaverForm f in forms)
                    {
                        if (!f.IsDisposed)
                        {
                            try { f.Close(); } catch { }
                        }
                    }
                    Application.Exit();
                };

                Action silentHandoffClose = delegate
                {
                    suppressLockOnExit = true;
                    foreach (ScreenSaverForm f in forms)
                    {
                        if (!f.IsDisposed)
                        {
                            try
                            {
                                f.PrepareSilentClose();
                                f.Close();
                            }
                            catch { }
                        }
                    }
                    Application.Exit();
                };

                foreach (ScreenSaverForm f in forms)
                {
                    f.RequestExitAll += exitAll;
                    if (f != primaryForm)
                    {
                        f.Show();
                    }
                }

                if (handoffEvent != null && primaryForm != null)
                {
                    primaryForm.Shown += delegate
                    {
                        try
                        {
                            if (handoffEvent.WaitOne(0))
                            {
                                silentHandoffClose();
                            }
                        }
                        catch { }
                    };

                    handoffWaitReg = ThreadPool.RegisterWaitForSingleObject(
                        handoffEvent,
                        delegate(object state, bool timedOut)
                        {
                            if (timedOut) return;
                            try
                            {
                                if (primaryForm != null && !primaryForm.IsDisposed && primaryForm.IsHandleCreated)
                                {
                                    primaryForm.BeginInvoke(silentHandoffClose);
                                }
                            }
                            catch { }
                        },
                        null,
                        Timeout.Infinite,
                        true
                    );
                }

                Cursor.Hide();
                try
                {
                    Application.Run(primaryForm);
                }
                finally
                {
                    if (handoffWaitReg != null)
                    {
                        try { handoffWaitReg.Unregister(null); } catch { }
                    }
                    // Guarantee lock even if closed via Alt+F4 or external close (unless handed off to .scr)
                    triggerLockIfNeeded();
                    foreach (ScreenSaverForm f in forms)
                    {
                        if (!f.IsDisposed)
                        {
                            try { f.Dispose(); } catch { }
                        }
                    }
                    Cursor.Show();
                }
            }
            finally
            {
                if (handoffEvent != null)
                {
                    try { handoffEvent.Dispose(); } catch { }
                }
                if (lockModeMutex != null)
                {
                    try { lockModeMutex.ReleaseMutex(); } catch { }
                    try { lockModeMutex.Dispose(); } catch { }
                }
                if (manualMutex != null)
                {
                    try { manualMutex.ReleaseMutex(); } catch { }
                    try { manualMutex.Dispose(); } catch { }
                }
                if (_singleInstanceMutex != null)
                {
                    try { _singleInstanceMutex.ReleaseMutex(); } catch { }
                    try { _singleInstanceMutex.Dispose(); } catch { }
                    _singleInstanceMutex = null;
                }
            }
        }
    }
}
