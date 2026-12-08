$ErrorActionPreference = "SilentlyContinue"

# Stop any running SmartSaver instances so files in %LOCALAPPDATA%\SmartSaver are not locked
Get-Process | Where-Object { $_.ProcessName -like "SmartSaver*" } | Stop-Process -Force
Start-Sleep -Milliseconds 300

$regPath = "HKCU:\Control Panel\Desktop"
$cur = (Get-ItemProperty -Path $regPath -Name "SCRNSAVE.EXE").'SCRNSAVE.EXE'
if ($cur -like "*SmartSaver*") {
    Remove-ItemProperty -Path $regPath -Name "SCRNSAVE.EXE"
    Set-ItemProperty -Path $regPath -Name "ScreenSaveActive" -Value "0"
}

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class WinSpiUninstall {
    [DllImport("user32.dll", SetLastError = true)]
    public static extern bool SystemParametersInfo(uint uiAction, uint uiParam, IntPtr pvParam, uint fWinIni);
}
"@
[WinSpiUninstall]::SystemParametersInfo(0x0011, 0, [IntPtr]::Zero, 3) | Out-Null

$installDir = Join-Path $env:LOCALAPPDATA "SmartSaver"
if (Test-Path $installDir) {
    Remove-Item $installDir -Recurse -Force
}

$lnkPath = Join-Path ([Environment]::GetFolderPath("Desktop")) "스마트세이버 실행.lnk"
if (Test-Path $lnkPath) {
    Remove-Item $lnkPath -Force
}

Write-Host "스마트세이버가 윈도우 화면 보호기에서 해제되고 깔끔하게 제거되었습니다." -ForegroundColor Yellow
