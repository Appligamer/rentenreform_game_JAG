@echo off
setlocal
cd /d "%~dp0"
title econo=me - Generation Zukunft (Renten-Simulation)

:: 1. Falls bereits kompilierte Release-EXE existiert -> direkt starten
if exist "GenerationZukunft.exe" (
    start "" "GenerationZukunft.exe"
    exit /b 0
)
if exist "dist\windows\GenerationZukunft.exe" (
    start "" "dist\windows\GenerationZukunft.exe"
    exit /b 0
)
if exist "dist\windows\GenerationZukunft_Windows\GenerationZukunft.exe" (
    start "" "dist\windows\GenerationZukunft_Windows\GenerationZukunft.exe"
    exit /b 0
)

:: 2. Offline Standalone-Modus ueber eingebettetes WebBundle (benoetigt KEIN Node.js)
set "WEB_DIR="
if exist "WebBundle\index.html" set "WEB_DIR=%CD%\WebBundle"
if not defined WEB_DIR if exist "web\dist\index.html" set "WEB_DIR=%CD%\web\dist"
if not defined WEB_DIR if exist "targets\macos\Resources\WebBundle\index.html" set "WEB_DIR=%CD%\targets\macos\Resources\WebBundle"
if not defined WEB_DIR if exist "targets\ios\Resources\WebBundle\index.html" set "WEB_DIR=%CD%\targets\ios\Resources\WebBundle"

if not defined WEB_DIR goto :try_dev

echo [OK] Offline-WebBundle gefunden: %WEB_DIR%
echo Starte lokales Desktop-Fenster...

set "PS_SCRIPT=%TEMP%\gz_launcher_%RANDOM%_%RANDOM%.ps1"
> "%PS_SCRIPT%" echo $ErrorActionPreference = 'SilentlyContinue'
>> "%PS_SCRIPT%" echo $root = [System.IO.Path]::GetFullPath($env:GZ_WEB_DIR)
>> "%PS_SCRIPT%" echo $rootWithSep = $root.TrimEnd('\') + '\'
>> "%PS_SCRIPT%" echo $listener = $null
>> "%PS_SCRIPT%" echo $port = 41735
>> "%PS_SCRIPT%" echo foreach ($p in 41735..41760) {
>> "%PS_SCRIPT%" echo   try {
>> "%PS_SCRIPT%" echo     $l = New-Object System.Net.HttpListener
>> "%PS_SCRIPT%" echo     $l.Prefixes.Add("http://127.0.0.1:$p/")
>> "%PS_SCRIPT%" echo     $l.Start()
>> "%PS_SCRIPT%" echo     $listener = $l
>> "%PS_SCRIPT%" echo     $port = $p
>> "%PS_SCRIPT%" echo     break
>> "%PS_SCRIPT%" echo   } catch {}
>> "%PS_SCRIPT%" echo }
>> "%PS_SCRIPT%" echo if (-not $listener) { exit 1 }
>> "%PS_SCRIPT%" echo $url = "http://127.0.0.1:$port/index.html"
>> "%PS_SCRIPT%" echo $pf = [Environment]::GetFolderPath('ProgramFiles')
>> "%PS_SCRIPT%" echo $pf86 = [Environment]::GetFolderPath('ProgramFilesX86')
>> "%PS_SCRIPT%" echo $localApp = [Environment]::GetFolderPath('LocalApplicationData')
>> "%PS_SCRIPT%" echo $profileDir = Join-Path $localApp 'GenerationZukunft\BrowserProfile'
>> "%PS_SCRIPT%" echo New-Item -ItemType Directory -Path $profileDir -Force ^| Out-Null
>> "%PS_SCRIPT%" echo $browserCandidates = @(
>> "%PS_SCRIPT%" echo   (Join-Path $pf86 'Microsoft\Edge\Application\msedge.exe'),
>> "%PS_SCRIPT%" echo   (Join-Path $pf 'Microsoft\Edge\Application\msedge.exe'),
>> "%PS_SCRIPT%" echo   (Join-Path $localApp 'Microsoft\Edge\Application\msedge.exe'),
>> "%PS_SCRIPT%" echo   (Join-Path $pf 'Google\Chrome\Application\chrome.exe'),
>> "%PS_SCRIPT%" echo   (Join-Path $pf86 'Google\Chrome\Application\chrome.exe'),
>> "%PS_SCRIPT%" echo   (Join-Path $localApp 'Google\Chrome\Application\chrome.exe')
>> "%PS_SCRIPT%" echo )
>> "%PS_SCRIPT%" echo $browser = $browserCandidates ^| Where-Object { Test-Path $_ } ^| Select-Object -First 1
>> "%PS_SCRIPT%" echo $proc = $null
>> "%PS_SCRIPT%" echo if ($browser) {
>> "%PS_SCRIPT%" echo   $proc = Start-Process -FilePath $browser -ArgumentList "--app=$url", "`"--user-data-dir=$profileDir`"", '--window-size=1280,840', '--no-first-run', '--no-default-browser-check', '--disable-features=Translate' -PassThru
>> "%PS_SCRIPT%" echo } else {
>> "%PS_SCRIPT%" echo   Start-Process $url
>> "%PS_SCRIPT%" echo }
>> "%PS_SCRIPT%" echo $mime = @{'.html'='text/html; charset=utf-8';'.js'='application/javascript; charset=utf-8';'.mjs'='application/javascript; charset=utf-8';'.css'='text/css; charset=utf-8';'.png'='image/png';'.jpg'='image/jpeg';'.jpeg'='image/jpeg';'.webp'='image/webp';'.svg'='image/svg+xml';'.json'='application/json; charset=utf-8';'.woff'='font/woff';'.woff2'='font/woff2';'.ico'='image/x-icon'}
>> "%PS_SCRIPT%" echo $idleDeadline = (Get-Date).AddMinutes(180)
>> "%PS_SCRIPT%" echo $pending = $listener.GetContextAsync()
>> "%PS_SCRIPT%" echo while ($listener.IsListening -and (Get-Date) -lt $idleDeadline) {
>> "%PS_SCRIPT%" echo   if ($proc -and $proc.HasExited) { break }
>> "%PS_SCRIPT%" echo   if ($pending.Wait(500)) {
>> "%PS_SCRIPT%" echo     try {
>> "%PS_SCRIPT%" echo       $ctx = $pending.Result
>> "%PS_SCRIPT%" echo       $pending = $listener.GetContextAsync()
>> "%PS_SCRIPT%" echo       $method = $ctx.Request.HttpMethod.ToUpperInvariant()
>> "%PS_SCRIPT%" echo       if ($method -ne 'GET' -and $method -ne 'HEAD') { $ctx.Response.StatusCode = 405; $ctx.Response.Close(); continue }
>> "%PS_SCRIPT%" echo       $rawPath = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
>> "%PS_SCRIPT%" echo       if ($rawPath.Contains('\') -or $rawPath.Contains([char]0)) { $ctx.Response.StatusCode = 400; $ctx.Response.Close(); continue }
>> "%PS_SCRIPT%" echo       if ([string]::IsNullOrEmpty($rawPath)) { $rawPath = 'index.html' }
>> "%PS_SCRIPT%" echo       $candidate = [System.IO.Path]::GetFullPath((Join-Path $root ($rawPath -replace '/', '\')))
>> "%PS_SCRIPT%" echo       if (-not ($candidate.Equals($root, [System.StringComparison]::OrdinalIgnoreCase) -or $candidate.StartsWith($rootWithSep, [System.StringComparison]::OrdinalIgnoreCase)) -or -not (Test-Path $candidate -PathType Leaf)) {
>> "%PS_SCRIPT%" echo         $reqExt = [System.IO.Path]::GetExtension($rawPath)
>> "%PS_SCRIPT%" echo         if ($rawPath -like 'artworks/*' -or $rawPath -like 'assets/*' -or -not [string]::IsNullOrEmpty($reqExt)) { $ctx.Response.StatusCode = 404; $ctx.Response.Close(); continue }
>> "%PS_SCRIPT%" echo         $candidate = Join-Path $root 'index.html'
>> "%PS_SCRIPT%" echo       }
>> "%PS_SCRIPT%" echo       $ext = [System.IO.Path]::GetExtension($candidate).ToLower()
>> "%PS_SCRIPT%" echo       $ctx.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' }
>> "%PS_SCRIPT%" echo       $ctx.Response.Headers['Cache-Control'] = 'no-cache'
>> "%PS_SCRIPT%" echo       $bytes = [System.IO.File]::ReadAllBytes($candidate)
>> "%PS_SCRIPT%" echo       $ctx.Response.ContentLength64 = $bytes.Length
>> "%PS_SCRIPT%" echo       if ($method -ne 'HEAD') { $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length) }
>> "%PS_SCRIPT%" echo       $ctx.Response.Close()
>> "%PS_SCRIPT%" echo     } catch {
>> "%PS_SCRIPT%" echo       try { if ($ctx) { $ctx.Response.Abort() } } catch {}
>> "%PS_SCRIPT%" echo     }
>> "%PS_SCRIPT%" echo   }
>> "%PS_SCRIPT%" echo }
>> "%PS_SCRIPT%" echo try { $listener.Stop() } catch {}
>> "%PS_SCRIPT%" echo Remove-Item -Path $MyInvocation.MyCommand.Path -Force -ErrorAction SilentlyContinue

set "GZ_WEB_DIR=%WEB_DIR%"
start "" /min powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%PS_SCRIPT%"
exit /b 0

:try_dev
where npm >nul 2>nul
if %errorlevel% equ 0 if exist "package.json" (
    if not exist "node_modules\.bin\vite.cmd" (
        echo [INFO] Installiere lokale Web-Pakete ^(npm install^)...
        call npm install --no-audit --no-fund
    )
    start "econo=me Dev Server" cmd /k "npm run dev"
    timeout /t 3 /nobreak >nul
    start "" http://localhost:3000
    exit /b 0
)

echo [FEHLER] Weder Release-EXE, WebBundle noch Node.js gefunden.
echo Tipp: Fuehre auf Windows .\scripts\windows\build_windows_exe.ps1 aus, um GenerationZukunft.exe zu erzeugen.
pause
exit /b 1
