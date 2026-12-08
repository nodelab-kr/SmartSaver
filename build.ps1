$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$srcDir = Join-Path $root "src"
$webDir = Join-Path $root "web"
$libDir = Join-Path $root "lib\webview2"
$distDir = Join-Path $root "dist"

Write-Host "=== 스마트세이버 (SmartSaver) 단일 EXE 빌드 시작 ===" -ForegroundColor Cyan

# 1. Ensure WebView2 DLLs exist
$coreDll = Join-Path $libDir "lib\net462\Microsoft.Web.WebView2.Core.dll"
$wfDll   = Join-Path $libDir "lib\net462\Microsoft.Web.WebView2.WinForms.dll"
$loader  = Join-Path $libDir "runtimes\win-x64\native\WebView2Loader.dll"

if (-not (Test-Path $coreDll)) {
    Write-Host "[1/4] WebView2 NuGet 패키지 다운로드 중..." -ForegroundColor Yellow
    New-Item -ItemType Directory -Force -Path (Join-Path $root "lib") | Out-Null
    $pkgVer = "1.0.2903.40"
    $nupkg = Join-Path $root "lib\webview2.zip"
    $url = "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$pkgVer/microsoft.web.webview2.$pkgVer.nupkg"
    Invoke-WebRequest -Uri $url -OutFile $nupkg -UseBasicParsing
    Expand-Archive -Path $nupkg -DestinationPath $libDir -Force
    Remove-Item $nupkg -Force
}

# 2. Locate Windows built-in C# compiler
$csc = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (-not (Test-Path $csc)) {
    throw "csc.exe를 찾을 수 없습니다: $csc"
}

# 3. Pack WebView2 DLLs + web/ into a single embedded payload ZIP
Write-Host "[2/4] 웹 리소스 & WebView2 런타임 패키징 중..." -ForegroundColor Yellow
$stageRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("SmartSaverStage_" + [Guid]::NewGuid().ToString("N"))
$payloadZip = Join-Path ([System.IO.Path]::GetTempPath()) ("SmartSaverPayload_" + [Guid]::NewGuid().ToString("N") + ".zip")
$payloadVer = Join-Path ([System.IO.Path]::GetTempPath()) ("SmartSaverPayload_" + [Guid]::NewGuid().ToString("N") + ".ver")

try {
    New-Item -ItemType Directory -Force -Path $stageRoot | Out-Null
    Copy-Item $coreDll $stageRoot -Force
    Copy-Item $wfDll $stageRoot -Force
    Copy-Item $loader $stageRoot -Force
    Copy-Item $webDir (Join-Path $stageRoot "web") -Recurse -Force

    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [System.IO.Compression.ZipFile]::CreateFromDirectory(
        $stageRoot,
        $payloadZip,
        [System.IO.Compression.CompressionLevel]::Optimal,
        $false
    )

    $hash = (Get-FileHash -Path $payloadZip -Algorithm SHA256).Hash.Substring(0, 12).ToLowerInvariant()
    [System.IO.File]::WriteAllText($payloadVer, $hash, (New-Object System.Text.UTF8Encoding($false)))

    # 4. Clean dist directory so ONLY single-file SmartSaver.exe remains
    if (Test-Path $distDir) {
        Remove-Item $distDir -Recurse -Force
    }
    New-Item -ItemType Directory -Force -Path $distDir | Out-Null
    $outExe = Join-Path $distDir "SmartSaver.exe"

    $csFiles = @(
        (Join-Path $srcDir "EmbeddedRuntime.cs"),
        (Join-Path $srcDir "AppConfig.cs"),
        (Join-Path $srcDir "Program.cs"),
        (Join-Path $srcDir "ScreenSaverForm.cs"),
        (Join-Path $srcDir "PreviewForm.cs"),
        (Join-Path $srcDir "SettingsForm.cs")
    )

    Write-Host "[3/4] 단일 파일 SmartSaver.exe 컴파일 중..." -ForegroundColor Yellow
    & $csc `
        /nologo `
        /utf8output `
        /target:winexe `
        /platform:x64 `
        /optimize+ `
        /out:$outExe `
        /reference:System.dll `
        /reference:System.Core.dll `
        /reference:System.Drawing.dll `
        /reference:System.Windows.Forms.dll `
        /reference:System.Web.Extensions.dll `
        /reference:System.IO.Compression.dll `
        /reference:System.IO.Compression.FileSystem.dll `
        /reference:$coreDll `
        /reference:$wfDll `
        "/resource:$payloadZip,SmartSaverPayload.zip" `
        "/resource:$payloadVer,SmartSaverPayload.ver" `
        $csFiles

    if ($LASTEXITCODE -ne 0) {
        throw "컴파일 실패 (ExitCode: $LASTEXITCODE)"
    }

    $sizeMB = [Math]::Round(((Get-Item $outExe).Length / 1MB), 2)
    Write-Host "[4/4] 빌드 검증 완료 (payload=$hash, 크기=${sizeMB} MB)" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "단일 EXE 빌드 성공! -> $outExe (${sizeMB} MB)" -ForegroundColor Green
    Write-Host "• 이 파일 하나만 복사해서 더블클릭하면 설치 없이 바로 실행됩니다." -ForegroundColor Gray
    Write-Host "• 윈도우 기본 화면 보호기 등록은 install.bat 을 실행하세요." -ForegroundColor Gray
}
finally {
    if (Test-Path $stageRoot) { Remove-Item $stageRoot -Recurse -Force -ErrorAction SilentlyContinue }
    if (Test-Path $payloadZip) { Remove-Item $payloadZip -Force -ErrorAction SilentlyContinue }
    if (Test-Path $payloadVer) { Remove-Item $payloadVer -Force -ErrorAction SilentlyContinue }
}
