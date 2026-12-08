using System;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace SmartSaver
{
    public class ScreenSaverForm : Form
    {
        private const int WM_SYSCOMMAND = 0x0112;
        private const int SC_SCREENSAVE = 0xF140;

        [StructLayout(LayoutKind.Sequential)]
        private struct LASTINPUTINFO
        {
            public uint cbSize;
            public uint dwTime;
        }

        [DllImport("user32.dll")]
        private static extern bool GetLastInputInfo(ref LASTINPUTINFO plii);

        public event EventHandler RequestExitAll;

        private readonly AppConfig _config;
        private readonly string _role;
        private readonly bool _isPrimary;
        private readonly string _testMood;
        private readonly bool _lockOnExit;
        private readonly int _sessionPokemonId;
        private readonly int _sessionBgSeed;
        private readonly Color _initialBackColor;
        private readonly double _graceMs;
        private WebView2 _webView;
        private Timer _inputTimer;
        private DateTime _startTime;
        private bool _baselineReady;
        private uint _baselineInputTick;
        private Point _baselineMousePos;
        private bool _exiting;

        public ScreenSaverForm(Screen screen, AppConfig config, string role, bool isPrimary, string testMood, bool lockOnExit, int sessionPokemonId, int sessionBgSeed)
        {
            _config = config;
            _role = role;
            _isPrimary = isPrimary;
            _testMood = testMood ?? "";
            _lockOnExit = lockOnExit;
            _sessionPokemonId = sessionPokemonId;
            _sessionBgSeed = sessionBgSeed;
            bool isLightTheme = (_role != "blank") && (_config.theme == "cream");
            _initialBackColor = isLightTheme ? Color.FromArgb(247, 244, 240) : Color.FromArgb(15, 23, 42);
            _graceMs = lockOnExit ? 1000.0 : 700.0;
            _startTime = DateTime.UtcNow;

            this.FormBorderStyle = FormBorderStyle.None;
            this.StartPosition = FormStartPosition.Manual;
            this.Bounds = screen.Bounds;
            this.TopMost = true;
            this.ShowInTaskbar = false;
            this.BackColor = _initialBackColor;
            this.KeyPreview = true;
            this.DoubleBuffered = true;

            this.KeyDown += OnUserExitEvent;
            this.MouseDown += OnUserExitEvent;

            if (_role != "blank")
            {
                InitWebView();
            }

            if (_isPrimary)
            {
                _inputTimer = new Timer();
                _inputTimer.Interval = 60;
                _inputTimer.Tick += OnInputTimerTick;
                _inputTimer.Start();
            }
        }

        protected override void WndProc(ref Message m)
        {
            if (m.Msg == WM_SYSCOMMAND && ((m.WParam.ToInt64() & 0xFFF0) == SC_SCREENSAVE))
            {
                // Suppress duplicate Windows screensaver activation while SmartSaver is already active.
                // Let SC_MONITORPOWER (0xF170) pass through untouched so monitor turn-off works normally.
                m.Result = IntPtr.Zero;
                return;
            }
            base.WndProc(ref m);
        }

        public void PrepareSilentClose()
        {
            _exiting = true;
            if (_inputTimer != null)
            {
                _inputTimer.Stop();
            }
        }

        private async void InitWebView()
        {
            try
            {
                _webView = new WebView2();
                _webView.Dock = DockStyle.Fill;
                _webView.DefaultBackgroundColor = _initialBackColor;
                this.Controls.Add(_webView);

                string userDataDir = AppConfig.GetWebViewUserDataDir();
                CoreWebView2Environment env = await CoreWebView2Environment.CreateAsync(null, userDataDir);
                await _webView.EnsureCoreWebView2Async(env);

                CoreWebView2 core = _webView.CoreWebView2;
                core.Settings.AreDefaultContextMenusEnabled = false;
                core.Settings.AreDevToolsEnabled = false;
                core.Settings.AreBrowserAcceleratorKeysEnabled = false;
                core.Settings.IsZoomControlEnabled = false;
                core.Settings.IsStatusBarEnabled = false;
                core.Settings.AreDefaultScriptDialogsEnabled = false;

                string webDir = AppConfig.GetWebDir();
                core.SetVirtualHostNameToFolderMapping(
                    "app.smartsaver",
                    webDir,
                    CoreWebView2HostResourceAccessKind.Allow
                );

                string injectScript = "window.__SMARTSAVER_CONFIG__ = " + _config.ToJson() + ";";
                if (_sessionPokemonId >= 1 && _sessionPokemonId <= 151)
                {
                    injectScript += "window.__SMARTSAVER_SESSION_POKEMON_ID__ = " + _sessionPokemonId + ";";
                }
                if (_sessionBgSeed > 0)
                {
                    injectScript += "window.__SMARTSAVER_SESSION_BG_SEED__ = " + _sessionBgSeed + ";";
                }
                await core.AddScriptToExecuteOnDocumentCreatedAsync(injectScript);

                core.WebMessageReceived += delegate(object sender, CoreWebView2WebMessageReceivedEventArgs e)
                {
                    try
                    {
                        string msg = e.TryGetWebMessageAsString();
                        if (msg == "exit")
                        {
                            TriggerExit();
                        }
                    }
                    catch { }
                };

                string queryRole = (_role == "same") ? "primary" : _role;
                string url = "https://app.smartsaver/index.html?role=" + Uri.EscapeDataString(queryRole);
                if (!string.IsNullOrEmpty(_testMood))
                {
                    url += "&mood=" + Uri.EscapeDataString(_testMood);
                }
                if (_lockOnExit)
                {
                    url += "&lock=1";
                }
                core.Navigate(url);
            }
            catch
            {
                // Keep clean dark screen if WebView2 init fails
            }
        }

        private uint GetLastInputTick()
        {
            LASTINPUTINFO info = new LASTINPUTINFO();
            info.cbSize = (uint)Marshal.SizeOf(info);
            if (GetLastInputInfo(ref info))
            {
                return info.dwTime;
            }
            return 0;
        }

        private void OnInputTimerTick(object sender, EventArgs e)
        {
            if (_exiting) return;

            // Grace period after launch so releasing hotkey (Ctrl+Alt+0) / Enter doesn't exit immediately
            if ((DateTime.UtcNow - _startTime).TotalMilliseconds < _graceMs)
            {
                return;
            }

            uint currentTick = GetLastInputTick();
            Point currentPos = Cursor.Position;

            if (!_baselineReady)
            {
                _baselineReady = true;
                _baselineInputTick = currentTick;
                _baselineMousePos = currentPos;
                return;
            }

            if (currentTick != _baselineInputTick)
            {
                int dx = currentPos.X - _baselineMousePos.X;
                int dy = currentPos.Y - _baselineMousePos.Y;
                double dist = Math.Sqrt(dx * dx + dy * dy);

                // Exit if mouse moved significantly OR input happened without mouse moving (key press / click / wheel)
                if (dist >= 15.0 || (dx == 0 && dy == 0))
                {
                    TriggerExit();
                }
                else
                {
                    // Ignore tiny accidental mouse vibration
                    _baselineInputTick = currentTick;
                }
            }
        }

        private void OnUserExitEvent(object sender, EventArgs e)
        {
            if ((DateTime.UtcNow - _startTime).TotalMilliseconds >= _graceMs)
            {
                TriggerExit();
            }
        }

        private void TriggerExit()
        {
            if (_exiting) return;
            _exiting = true;

            if (_inputTimer != null)
            {
                _inputTimer.Stop();
            }

            if (RequestExitAll != null)
            {
                RequestExitAll(this, EventArgs.Empty);
            }
            else
            {
                Application.Exit();
            }
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                if (_inputTimer != null)
                {
                    _inputTimer.Stop();
                    _inputTimer.Dispose();
                }
                if (_webView != null)
                {
                    _webView.Dispose();
                }
            }
            base.Dispose(disposing);
        }
    }
}
