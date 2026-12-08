@echo off
chcp 65001 >nul
if exist "%~dp0install.ps1" (
    powershell -ExecutionPolicy Bypass -File "%~dp0install.ps1"
) else if exist "%~dp0SmartSaver.exe" (
    "%~dp0SmartSaver.exe" --install
) else if exist "%~dp0dist\SmartSaver.exe" (
    "%~dp0dist\SmartSaver.exe" --install
) else (
    echo SmartSaver.exe를 찾을 수 없습니다.
)
echo.
pause
