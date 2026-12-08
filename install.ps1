$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$distExe = Join-Path $root "dist\SmartSaver.exe"
$localExe = Join-Path $root "SmartSaver.exe"

if (Test-Path $distExe) {
    $sourceExe = $distExe
} elseif (Test-Path $localExe) {
    $sourceExe = $localExe
} else {
    & (Join-Path $root "build.ps1")
    $sourceExe = $distExe
}

$installDir = Join-Path $env:LOCALAPPDATA "SmartSaver"
New-Item -ItemType Directory -Force -Path $installDir | Out-Null

# Clean up legacy loose DLLs / web folder from previous non-single-exe installs
foreach ($legacy in @("Microsoft.Web.WebView2.Core.dll", "Microsoft.Web.WebView2.WinForms.dll", "WebView2Loader.dll", "web")) {
    $p = Join-Path $installDir $legacy
    if (Test-Path $p) {
        Remove-Item $p -Recurse -Force -ErrorAction SilentlyContinue
    }
}

$scrPath = Join-Path $installDir "SmartSaver.scr"
$lockExePath = Join-Path $installDir "SmartSaverLock.exe"

Write-Host "[1/3] 단일 실행 파일 설치 중 -> $installDir" -ForegroundColor Cyan
Copy-Item $sourceExe $scrPath -Force

# Use NTFS HardLink to avoid duplicating file size; fall back to Copy-Item if needed
if (Test-Path $lockExePath) {
    Remove-Item $lockExePath -Force -ErrorAction SilentlyContinue
}
try {
    New-Item -ItemType HardLink -Path $lockExePath -Target $scrPath | Out-Null
} catch {
    Copy-Item $sourceExe $lockExePath -Force
}

Write-Host "[2/3] 윈도우 화면 보호기로 등록 중..." -ForegroundColor Cyan
$regPath = "HKCU:\Control Panel\Desktop"
Set-ItemProperty -Path $regPath -Name "SCRNSAVE.EXE" -Value $scrPath
Set-ItemProperty -Path $regPath -Name "ScreenSaveActive" -Value "1"
Set-ItemProperty -Path $regPath -Name "ScreenSaverIsSecure" -Value "1"

$curTimeout = (Get-ItemProperty -Path $regPath -Name "ScreenSaveTimeOut" -ErrorAction SilentlyContinue).ScreenSaveTimeOut
if (-not $curTimeout -or [int]$curTimeout -le 0) {
    Set-ItemProperty -Path $regPath -Name "ScreenSaveTimeOut" -Value "300"
}

# Notify Windows of screensaver settings change
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class WinSpi {
    [DllImport("user32.dll", SetLastError = true)]
    public static extern bool SystemParametersInfo(uint uiAction, uint uiParam, IntPtr pvParam, uint fWinIni);
}
"@
# SPI_SETSCREENSAVEACTIVE = 0x0011, SPIF_UPDATEINIFILE | SPIF_SENDCHANGE = 3
[WinSpi]::SystemParametersInfo(0x0011, 1, [IntPtr]::Zero, 3) | Out-Null

Write-Host "[3/3] 바탕화면 즉시 잠금 바로가기 생성 중 (Ctrl+Alt+0)..." -ForegroundColor Cyan
$desktop = [Environment]::GetFolderPath("Desktop")
$lnkPath = Join-Path $desktop "스마트세이버 실행.lnk"
$wsh = New-Object -ComObject WScript.Shell
$sc = $wsh.CreateShortcut($lnkPath)
$sc.TargetPath = $lockExePath
$sc.Arguments = "/s --lock"
$sc.Hotkey = "CTRL+ALT+0"
$sc.WorkingDirectory = $installDir
$sc.Description = "스마트세이버 즉시 실행 (해제 시 Windows 자동 잠금, 단축키: Ctrl+Alt+0)"
$sc.Save()

Write-Host ""
Write-Host "=== 설치 완료! ===" -ForegroundColor Green
Write-Host "• 설치 위치: $scrPath"
Write-Host "• 잠금 실행기: $lockExePath"
Write-Host "• 잠금 연동: '다시 시작할 때 로그온 화면 표시'가 활성화되었습니다."
Write-Host "• 즉시 잠금 단축키: Ctrl + Alt + 0 (스마트세이버 실행 후 마우스/키 입력 시 자동 잠금)"
Write-Host "• 대기 시간: Windows [화면 보호기 설정] 창에서 원하는 분 단위로 조정할 수 있습니다."
