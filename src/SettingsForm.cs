using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace SmartSaver
{
    public class SettingsForm : Form
    {
        private WebView2 _webView;
        private AppConfig _config;

        public SettingsForm()
        {
            _config = AppConfig.Load();

            this.Text = "스마트세이버 설정 (SmartSaver)";
            this.ClientSize = new Size(920, 795);
            this.MinimumSize = new Size(760, 620);
            this.StartPosition = FormStartPosition.CenterScreen;
            this.BackColor = Color.FromArgb(15, 23, 42);

            InitWebView();
        }

        private async void InitWebView()
        {
            try
            {
                _webView = new WebView2();
                _webView.Dock = DockStyle.Fill;
                _webView.DefaultBackgroundColor = Color.FromArgb(15, 23, 42);
                this.Controls.Add(_webView);

                string userDataDir = AppConfig.GetWebViewUserDataDir();
                CoreWebView2Environment env = await CoreWebView2Environment.CreateAsync(null, userDataDir);
                await _webView.EnsureCoreWebView2Async(env);

                CoreWebView2 core = _webView.CoreWebView2;
                core.Settings.AreDefaultContextMenusEnabled = false;
                core.Settings.AreDevToolsEnabled = false;
                core.Settings.IsZoomControlEnabled = false;
                core.Settings.IsStatusBarEnabled = false;

                string webDir = AppConfig.GetWebDir();
                core.SetVirtualHostNameToFolderMapping(
                    "app.smartsaver",
                    webDir,
                    CoreWebView2HostResourceAccessKind.Allow
                );

                string installedLiteral = Program.IsInstalled() ? "true" : "false";
                string injectScript =
                    "window.__SMARTSAVER_CONFIG__ = " + _config.ToJson() + ";" +
                    "window.__SMARTSAVER_INSTALLED__ = " + installedLiteral + ";";
                await core.AddScriptToExecuteOnDocumentCreatedAsync(injectScript);

                core.WebMessageReceived += OnWebMessageReceived;
                core.Navigate("https://app.smartsaver/settings.html");
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "설정 화면을 불러오는 중 오류가 발생했습니다.\nEdge WebView2 런타임이 설치되어 있는지 확인해주세요.\n\n" + ex.Message,
                    "스마트세이버",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
            }
        }

        private void OnWebMessageReceived(object sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            try
            {
                string rawJson = e.WebMessageAsJson;
                JavaScriptSerializer ser = new JavaScriptSerializer();
                Dictionary<string, object> msg = ser.Deserialize<Dictionary<string, object>>(rawJson);
                if (msg == null || !msg.ContainsKey("action")) return;

                string action = Convert.ToString(msg["action"]);

                if (action == "save" || action == "preview" || action == "lock" || action == "install")
                {
                    if (msg.ContainsKey("config") && msg["config"] != null)
                    {
                        string cfgJson = ser.Serialize(msg["config"]);
                        _config = AppConfig.FromJson(cfgJson);
                        _config.Save();
                    }

                    if (action == "save")
                    {
                        _webView.CoreWebView2.PostWebMessageAsString("saved");
                    }
                    else if (action == "preview" || action == "lock")
                    {
                        string mood = msg.ContainsKey("mood") ? Convert.ToString(msg["mood"]) : "";
                        string exePath = Application.ExecutablePath;
                        string args = action == "lock" ? "/s --lock" : "/s";
                        if (!string.IsNullOrEmpty(mood))
                        {
                            args += " --mood=" + mood;
                        }
                        Process.Start(exePath, args);
                    }
                    else if (action == "install")
                    {
                        string resultMsg;
                        bool ok = Program.InstallCore(out resultMsg);
                        string payload = ser.Serialize(new Dictionary<string, object>
                        {
                            { "type", "installStatus" },
                            { "installed", Program.IsInstalled() },
                            { "ok", ok },
                            { "message", resultMsg }
                        });
                        _webView.CoreWebView2.PostWebMessageAsJson(payload);
                    }
                }
                else if (action == "uninstall")
                {
                    string resultMsg;
                    bool ok = Program.UninstallCore(true, out resultMsg);
                    string payload = ser.Serialize(new Dictionary<string, object>
                    {
                        { "type", "installStatus" },
                        { "installed", Program.IsInstalled() },
                        { "ok", ok },
                        { "message", resultMsg }
                    });
                    _webView.CoreWebView2.PostWebMessageAsJson(payload);
                }
                else if (action == "openWindowsSettings")
                {
                    Process.Start("control.exe", "desk.cpl,,@screensaver");
                }
                else if (action == "close")
                {
                    this.Close();
                }
            }
            catch (Exception ex)
            {
                MessageBox.Show("처리 중 오류: " + ex.Message, "스마트세이버");
            }
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing && _webView != null)
            {
                _webView.Dispose();
            }
            base.Dispose(disposing);
        }
    }
}
