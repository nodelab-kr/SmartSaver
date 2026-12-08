using System;
using System.IO;
using System.Text;
using System.Web.Script.Serialization;

namespace SmartSaver
{
    public class AppConfig
    {
        public string workStart { get; set; }
        public string workEnd { get; set; }
        public string lunchStart { get; set; }
        public string lunchEnd { get; set; }
        public int payday { get; set; }
        public string character { get; set; }
        public string characterMode { get; set; }
        public int pokemonId { get; set; }
        public string spriteStyle { get; set; }
        public string theme { get; set; }
        public string nickname { get; set; }
        public string customMessage { get; set; }
        public string secondaryMode { get; set; }
        public bool showSeconds { get; set; }
        public bool showConfetti { get; set; }
        public bool checkHolidays { get; set; }
        public bool adjustPaydayToBizDay { get; set; }
        public int[] workDays { get; set; }

        public AppConfig()
        {
            workStart = "09:00";
            workEnd = "18:00";
            lunchStart = "12:00";
            lunchEnd = "13:00";
            payday = 31;
            character = "pikachu";
            characterMode = "fixed";
            pokemonId = 0;
            spriteStyle = "pixel";
            theme = "auto";
            nickname = "직장인";
            customMessage = "";
            secondaryMode = "mini";
            showSeconds = true;
            showConfetti = true;
            checkHolidays = true;
            adjustPaydayToBizDay = true;
            workDays = new int[] { 1, 2, 3, 4, 5 };
        }

        public static string GetAppDataDir()
        {
            string dir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "SmartSaver"
            );
            if (!Directory.Exists(dir))
            {
                Directory.CreateDirectory(dir);
            }
            return dir;
        }

        public static string GetConfigPath()
        {
            return Path.Combine(GetAppDataDir(), "config.json");
        }

        public static string GetWebViewUserDataDir()
        {
            string dir = Path.Combine(GetAppDataDir(), "WebView2Cache");
            if (!Directory.Exists(dir))
            {
                Directory.CreateDirectory(dir);
            }
            return dir;
        }

        public static string GetWebDir()
        {
            if (!string.IsNullOrEmpty(EmbeddedRuntime.WebDir) && Directory.Exists(EmbeddedRuntime.WebDir))
            {
                return EmbeddedRuntime.WebDir;
            }
            string exeDir = AppDomain.CurrentDomain.BaseDirectory;
            string direct = Path.Combine(exeDir, "web");
            if (Directory.Exists(direct))
            {
                return direct;
            }
            string parent = Path.GetFullPath(Path.Combine(exeDir, "..\\web"));
            if (Directory.Exists(parent))
            {
                return parent;
            }
            return direct;
        }

        public static AppConfig Load()
        {
            try
            {
                string path = GetConfigPath();
                if (File.Exists(path))
                {
                    string json = File.ReadAllText(path, Encoding.UTF8);
                    JavaScriptSerializer ser = new JavaScriptSerializer();
                    AppConfig cfg = ser.Deserialize<AppConfig>(json);
                    if (cfg != null)
                    {
                        cfg.Normalize();
                        return cfg;
                    }
                }
            }
            catch
            {
                // Fallback to default config
            }
            AppConfig fallback = new AppConfig();
            fallback.Normalize();
            return fallback;
        }

        public void Normalize()
        {
            if (string.IsNullOrEmpty(workStart)) workStart = "09:00";
            if (string.IsNullOrEmpty(workEnd)) workEnd = "18:00";
            if (string.IsNullOrEmpty(lunchStart)) lunchStart = "12:00";
            if (string.IsNullOrEmpty(lunchEnd)) lunchEnd = "13:00";
            if (payday < 0 || payday > 31) payday = 31;
            if (pokemonId < 1 || pokemonId > 151)
            {
                if (character == "eevee") pokemonId = 133;
                else if (character == "ditto") pokemonId = 132;
                else pokemonId = 25;
            }
            if (characterMode == "hourly") characterMode = "random";
            if (characterMode != "fixed" && characterMode != "random") characterMode = "fixed";
            spriteStyle = "pixel";
            if (string.IsNullOrEmpty(character)) character = "pikachu";
            if (theme != "auto" && theme != "dark" && theme != "cream" && theme != "sunset" && theme != "neon") theme = "auto";
            if (nickname == null) nickname = "직장인";
            if (customMessage == null) customMessage = "";
            showSeconds = true;
            if (secondaryMode != "mini" && secondaryMode != "same" && secondaryMode != "blank") secondaryMode = "mini";
            if (workDays == null || workDays.Length == 0) workDays = new int[] { 1, 2, 3, 4, 5 };
        }

        public string ToJson()
        {
            Normalize();
            JavaScriptSerializer ser = new JavaScriptSerializer();
            return ser.Serialize(this);
        }

        public void Save()
        {
            Normalize();
            string path = GetConfigPath();
            File.WriteAllText(path, ToJson(), new UTF8Encoding(false));
        }

        public static AppConfig FromJson(string json)
        {
            JavaScriptSerializer ser = new JavaScriptSerializer();
            AppConfig cfg = ser.Deserialize<AppConfig>(json);
            if (cfg == null) cfg = new AppConfig();
            cfg.Normalize();
            return cfg;
        }
    }
}
