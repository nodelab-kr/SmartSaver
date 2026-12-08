@echo off
chcp 65001 >nul
if exist "%~dp0SmartSaver.exe" (
    start "" "%~dp0SmartSaver.exe" /c
    exit /b
)
if not exist "%~dp0dist\SmartSaver.exe" (
    powershell -ExecutionPolicy Bypass -File "%~dp0build.ps1"
)
start "" "%~dp0dist\SmartSaver.exe" /c
