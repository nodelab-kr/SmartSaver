@echo off
chcp 65001 >nul
if exist "%~dp0uninstall.ps1" (
    powershell -ExecutionPolicy Bypass -File "%~dp0uninstall.ps1"
) else if exist "%~dp0SmartSaver.exe" (
    "%~dp0SmartSaver.exe" --uninstall
) else if exist "%~dp0dist\SmartSaver.exe" (
    "%~dp0dist\SmartSaver.exe" --uninstall
) else (
    echo SmartSaver.exe를 찾을 수 없습니다.
)
echo.
pause
