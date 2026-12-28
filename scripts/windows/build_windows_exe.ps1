<#
.SYNOPSIS
Erzeugt aus dem WebBundle eine gepruefte, eigenstaendige GenerationZukunft.exe, ein portables ZIP-Archiv, optional einen Inno-Setup-Installer und SHA256SUMS.txt unter dist\windows\.
#>
param(
    [string]$PfxPath = "",
    [SecureString]$PfxSecurePassword = $null,
    [string]$CertThumbprint = "",
    [switch]$CreateDevCert,
    [switch]$SkipSign,
    [switch]$SkipSelfTest,
    [switch]$SkipInno
)

$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$WinTargetDir = Join-Path $RootDir "targets\windows"
$OutDir = Join-Path $RootDir "dist\windows"
$BundleDir = Join-Path $OutDir "GenerationZukunft_Windows"
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

$AppVersion = "1.0.0"
$PkgPath = Join-Path $RootDir "package.json"
if (Test-Path $PkgPath) {
    try {
        $pkg = Get-Content $PkgPath -Raw -Encoding UTF8 | ConvertFrom-Json
        if ($pkg.version) { $AppVersion = [string]$pkg.version }
    } catch {}
}
$AssemblyVersion = if ($AppVersion -match '^\d+\.\d+\.\d+$') { "$AppVersion.0" } else { "1.0.0.0" }

Write-Host "=== Generation Zukunft v${AppVersion}: Windows EXE Release Packaging ===" -ForegroundColor Yellow
if (Test-Path $OutDir) { Remove-Item -Recurse -Force $OutDir }
New-Item -ItemType Directory -Path $BundleDir -Force | Out-Null

$ArtworksDir = Join-Path $RootDir "artworks"

# 1. Web-Build aktualisieren (falls Node/Vite lokal verfuegbar) & WebBundle zusammenstellen
Write-Host "[1/5] Bereite WebBundle vor..." -ForegroundColor Cyan
if ((Get-Command npm -ErrorAction SilentlyContinue) -and (Test-Path (Join-Path $RootDir "package.json")) -and (Test-Path (Join-Path $RootDir "node_modules"))) {
    Push-Location $RootDir
    try {
        npm run build
        if ($LASTEXITCODE -ne 0) {
            throw "npm run build fehlgeschlagen (Exit-Code $LASTEXITCODE)."
        }
    } finally {
        Pop-Location
    }
}

$WebSource = Join-Path $RootDir "web\dist"
if (-not (Test-Path (Join-Path $WebSource "index.html"))) {
    $WebSource = Join-Path $RootDir "targets\macos\Resources\WebBundle"
}
if (-not (Test-Path (Join-Path $WebSource "index.html"))) {
    $WebSource = Join-Path $RootDir "targets\ios\Resources\WebBundle"
}
if (-not (Test-Path (Join-Path $WebSource "index.html"))) {
    throw "Kein WebBundle gefunden. Bitte zuerst 'npm run build' ausfuehren."
}

$StagingWeb = Join-Path $OutDir "_web_staging"
$TargetAssets = Join-Path $StagingWeb "assets"
New-Item -ItemType Directory -Path $TargetAssets -Force | Out-Null
Copy-Item -Path (Join-Path $WebSource "index.html") -Destination $StagingWeb -Force

$SourceAssets = Join-Path $WebSource "assets"
if (Test-Path $SourceAssets) {
    Get-ChildItem -Path $SourceAssets -Recurse -File | ForEach-Object {
        $rel = $_.FullName.Substring($SourceAssets.Length).TrimStart('\', '/')
        $dest = Join-Path $TargetAssets $rel
        $destParent = Split-Path -Parent $dest
        if (-not (Test-Path $destParent)) { New-Item -ItemType Directory -Path $destParent -Force | Out-Null }
        Copy-Item -Path $_.FullName -Destination $dest -Force
    }
}

$SourceArtworks = Join-Path $WebSource "artworks"
if (Test-Path $SourceArtworks) {
    Copy-Item -Path $SourceArtworks -Destination (Join-Path $StagingWeb "artworks") -Recurse -Force
}
if (Test-Path $ArtworksDir) {
    Get-ChildItem -Path $ArtworksDir -Recurse -File | Where-Object {
        $_.Extension -match '^\.(png|jpg|jpeg|webp|svg)$'
    } | ForEach-Object {
        $rel = $_.FullName.Substring($ArtworksDir.Length).TrimStart('\', '/')
        $dest = Join-Path (Join-Path $StagingWeb "artworks") $rel
        $destParent = Split-Path -Parent $dest
        if (-not (Test-Path $destParent)) { New-Item -ItemType Directory -Path $destParent -Force | Out-Null }
        Copy-Item -Path $_.FullName -Destination $dest -Force
    }
}

$StagedJsCount = (Get-ChildItem -Path $TargetAssets -Recurse -File -Filter "*.js" -ErrorAction SilentlyContinue).Count
if (-not (Test-Path (Join-Path $StagingWeb "index.html")) -or $StagedJsCount -eq 0) {
    throw "Unvollstaendiges WebBundle in $StagingWeb (index.html oder JS-Bundle fehlt)."
}

Copy-Item -Path (Join-Path $RootDir "GenerationZukunft_Windows.bat") -Destination $BundleDir -Force

# 2. Eigenstaendige GenerationZukunft.exe mit .NET csc.exe kompilieren
$SingleExePath = Join-Path $OutDir "GenerationZukunft.exe"
$IconPath = Join-Path $WinTargetDir "resources\app_icon.ico"
$ManifestTemplate = Join-Path $WinTargetDir "resources\app.manifest"
$HostCsPath = Join-Path $WinTargetDir "src\LauncherHost.cs"

$CscCandidates = @(
    (Join-Path $env:WINDIR "Microsoft.NET\Framework64\v4.0.30319\csc.exe"),
    (Join-Path $env:WINDIR "Microsoft.NET\Framework\v4.0.30319\csc.exe")
)
$CscExe = $CscCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $CscExe) {
    throw ".NET Framework csc.exe wurde nicht gefunden."
}
if (-not (Test-Path $HostCsPath)) {
    throw "C#-Host-Datei fehlt: $HostCsPath"
}

Write-Host "[2/5] Kompiliere GenerationZukunft.exe v$AppVersion (csc.exe, C# 5)..." -ForegroundColor Cyan

if (Test-Path $IconPath) {
    Copy-Item -Path $IconPath -Destination (Join-Path $StagingWeb "favicon.ico") -Force
}

$EmbeddedZip = Join-Path $OutDir "WebBundle.zip"
if (Test-Path $EmbeddedZip) { Remove-Item -Force $EmbeddedZip }
try {
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [System.IO.Compression.ZipFile]::CreateFromDirectory(
        $StagingWeb,
        $EmbeddedZip,
        [System.IO.Compression.CompressionLevel]::Optimal,
        $false
    )
} catch {
    Compress-Archive -Path (Join-Path $StagingWeb "*") -DestinationPath $EmbeddedZip -Force
}

$ManifestPath = Join-Path $OutDir "app.manifest"
if (Test-Path $ManifestTemplate) {
    $manifestRaw = Get-Content -Path $ManifestTemplate -Raw -Encoding UTF8
    $manifestContent = $manifestRaw.Replace('version="1.0.0.0"', "version=`"$AssemblyVersion`"")
    [System.IO.File]::WriteAllText($ManifestPath, $manifestContent, $Utf8NoBom)
} else {
    throw "Manifest-Vorlage fehlt: $ManifestTemplate"
}

$AssemblyInfoPath = Join-Path $OutDir "AssemblyInfo.cs"
$AssemblyInfoCode = @"
using System.Reflection;
using System.Runtime.InteropServices;

[assembly: AssemblyTitle("Generation Zukunft - Renten-Simulation")]
[assembly: AssemblyDescription("Interaktive Simulation zur deutschen Rentenversicherung (econo=me)")]
[assembly: AssemblyConfiguration("Release")]
[assembly: AssemblyProduct("Generation Zukunft")]
[assembly: AssemblyCompany("Jacob Glathe & Team (econo=me)")]
[assembly: AssemblyTrademark("econo=me")]
[assembly: AssemblyCopyright("Copyright (c) 2026 Jacob Glathe & Team")]
[assembly: ComVisible(false)]
[assembly: AssemblyVersion("$AssemblyVersion")]
[assembly: AssemblyFileVersion("$AssemblyVersion")]
[assembly: AssemblyInformationalVersion("$AppVersion")]
"@
[System.IO.File]::WriteAllText($AssemblyInfoPath, $AssemblyInfoCode, $Utf8NoBom)

$NetDir = Split-Path -Parent $CscExe
$CompArgs = @(
    "/nologo",
    "/utf8output",
    "/langversion:5",
    "/platform:anycpu",
    "/target:winexe",
    "/optimize+",
    "/out:$SingleExePath",
    "/r:System.dll",
    "/r:System.Core.dll",
    "/r:System.Windows.Forms.dll",
    "/r:$(Join-Path $NetDir 'System.IO.Compression.dll')",
    "/r:$(Join-Path $NetDir 'System.IO.Compression.FileSystem.dll')",
    "/win32manifest:$ManifestPath",
    "/resource:$EmbeddedZip,WebBundle.zip"
)
if (Test-Path $IconPath) {
    $CompArgs += "/win32icon:$IconPath"
}
$CompArgs += $HostCsPath
$CompArgs += $AssemblyInfoPath

& $CscExe @CompArgs
if ($LASTEXITCODE -ne 0 -or -not (Test-Path $SingleExePath)) {
    throw "Kompilierung von GenerationZukunft.exe fehlgeschlagen (Exit-Code $LASTEXITCODE)."
}
Remove-Item -Force $AssemblyInfoPath, $EmbeddedZip, $ManifestPath -ErrorAction SilentlyContinue
if (Test-Path $StagingWeb) { Remove-Item -Recurse -Force $StagingWeb -ErrorAction SilentlyContinue }

# PE-Header und Mindestgroesse pruefen
$ExeInfo = Get-Item $SingleExePath
if ($ExeInfo.Length -lt 102400) {
    throw "Kompilierte EXE ist unerwartet klein ($($ExeInfo.Length) Bytes)."
}
$HeaderBytes = New-Object byte[] 2
$fsHeader = [System.IO.File]::OpenRead($SingleExePath)
try {
    [void]$fsHeader.Read($HeaderBytes, 0, 2)
} finally {
    $fsHeader.Dispose()
}
if ($HeaderBytes[0] -ne 0x4D -or $HeaderBytes[1] -ne 0x5A) {
    throw "Kompilierte Datei hat keinen gueltigen Windows PE-Header (MZ)."
}

# 3. SHA-256 Code-Signatur (PFX / Zertifikatsspeicher / lokales Dev-Zertifikat)
$SignMode = "NICHT_SIGNIERT"
function Invoke-SignExecutable {
    param([string]$TargetExe)
    if ($SkipSign -or -not (Test-Path $TargetExe)) { return }

    $cert = $null
    $isSelfSigned = $false

    if (-not $PfxPath) {
        foreach ($cand in @((Join-Path $RootDir "code-signing.pfx"), (Join-Path $PSScriptRoot "code-signing.pfx"))) {
            if (Test-Path $cand) { $PfxPath = $cand; break }
        }
    }
    if ($PfxPath -and (Test-Path $PfxPath)) {
        $secPwd = $null
        try {
            if ($PfxSecurePassword) {
                $secPwd = $PfxSecurePassword
            } else {
                $secPwd = Read-Host "PFX-Passwort eingeben" -AsSecureString
            }
            $cert = New-Object System.Security.Cryptography.X509Certificates.X509Certificate2(
                $PfxPath,
                $secPwd,
                [System.Security.Cryptography.X509Certificates.X509KeyStorageFlags]::DefaultKeySet
            )
        } finally {
            if ($secPwd -and -not $PfxSecurePassword) { $secPwd.Dispose() }
        }
    }

    if (-not $cert -and $CertThumbprint) {
        $cert = Get-ChildItem Cert:\CurrentUser\My -CodeSigningCert | Where-Object { $_.Thumbprint -eq $CertThumbprint } | Select-Object -First 1
    }
    if (-not $cert) {
        $cert = Get-ChildItem Cert:\CurrentUser\My -CodeSigningCert | Where-Object { $_.Issuer -ne $_.Subject } | Select-Object -First 1
    }

    try {
        if (-not $cert -and $CreateDevCert) {
            $isSelfSigned = $true
            $subject = "CN=Jacob Glathe (Generation Zukunft Local)"
            $cert = Get-ChildItem Cert:\CurrentUser\My -CodeSigningCert | Where-Object { $_.Subject -eq $subject } | Select-Object -First 1
            if (-not $cert) {
                Write-Host "      Erstelle lokales Code-Signing-Zertifikat ($subject)..." -ForegroundColor DarkCyan
                $cert = New-SelfSignedCertificate -Type CodeSigningCert -Subject $subject -CertStoreLocation "Cert:\CurrentUser\My" -NotAfter (Get-Date).AddYears(5)
                $storeRoot = $null
                $storePub = $null
                try {
                    $storeRoot = New-Object System.Security.Cryptography.X509Certificates.X509Store("Root", "CurrentUser")
                    $storeRoot.Open("ReadWrite")
                    $storeRoot.Add($cert)
                    $storePub = New-Object System.Security.Cryptography.X509Certificates.X509Store("TrustedPublisher", "CurrentUser")
                    $storePub.Open("ReadWrite")
                    $storePub.Add($cert)
                } catch {
                    Write-Warning "Hinweis: Lokales Dev-Zertifikat konnte nicht in den Vertrauensspeicher importiert werden ($($_.Exception.Message))."
                } finally {
                    if ($storeRoot) { $storeRoot.Close(); $storeRoot.Dispose() }
                    if ($storePub) { $storePub.Close(); $storePub.Dispose() }
                }
            }
        } elseif (-not $cert) {
            Write-Host "      Kein Zertifikat angegeben (nutze -PfxPath, -CertThumbprint oder explizit -CreateDevCert)." -ForegroundColor DarkYellow
        }

        if ($cert) {
            if ($isSelfSigned) {
                $sig = Set-AuthenticodeSignature -FilePath $TargetExe -Certificate $cert -HashAlgorithm SHA256
                if ($sig.Status -eq "Valid" -or $sig.Status -eq "UnknownError") {
                    $script:SignMode = "LOKAL_SELBSTSIGNIERT"
                }
            } else {
                $sig = Set-AuthenticodeSignature -FilePath $TargetExe -Certificate $cert -HashAlgorithm SHA256 -TimestampServer "https://timestamp.digicert.com"
                if ($sig.Status -eq "Valid") {
                    $script:SignMode = "CA_OFFIZIELL"
                } else {
                    Write-Warning "Code-Signatur nicht vollstaendig gueltig (Status: $($sig.Status), $($sig.StatusMessage))."
                    $script:SignMode = "SIGNIERUNG_PRUEFEN"
                }
            }
        }
    } catch {
        Write-Host "      Hinweis: Signierung uebersprungen ($($_.Exception.Message))" -ForegroundColor DarkYellow
    }
}

Write-Host "[3/5] Signiere GenerationZukunft.exe (SHA-256)..." -ForegroundColor Cyan
Invoke-SignExecutable -TargetExe $SingleExePath

# 4. Headless Selbsttest der finalen GenerationZukunft.exe
if (-not $SkipSelfTest) {
    Write-Host "[4/5] Starte Selbsttest der finalen GenerationZukunft.exe..." -ForegroundColor Cyan
    $SelfTestReport = Join-Path $OutDir "_selftest_report.txt"
    $selfProc = Start-Process -FilePath $SingleExePath -ArgumentList "--self-test", "`"--self-test-report=$SelfTestReport`"" -Wait -PassThru -NoNewWindow
    if (Test-Path $SelfTestReport) {
        Get-Content $SelfTestReport -Encoding UTF8 | ForEach-Object { Write-Host "      $_" -ForegroundColor DarkGray }
        Remove-Item -Force $SelfTestReport -ErrorAction SilentlyContinue
    }
    if ($selfProc.ExitCode -ne 0) {
        throw "Selbsttest von GenerationZukunft.exe fehlgeschlagen (Exit-Code $($selfProc.ExitCode))."
    }
} else {
    Write-Host "[4/5] Selbsttest uebersprungen (-SkipSelfTest)." -ForegroundColor DarkYellow
}

Copy-Item -Path $SingleExePath -Destination (Join-Path $BundleDir "GenerationZukunft.exe") -Force

$ReadmeLines = @(
    "Generation Zukunft v$AppVersion - Windows Edition (econo=me)",
    "==========================================================",
    "",
    "STARTEN:",
    "  Doppelklick auf GenerationZukunft.exe (oder GenerationZukunft_Windows.bat).",
    "  Es wird kein Node.js, kein Python und kein Admin-Recht benoetigt.",
    "",
    "VORAUSSETZUNGEN:",
    "  - Windows 10 oder Windows 11 (64-Bit)",
    "  - .NET Framework 4.5+ (standardmaessig in Windows enthalten)",
    "  - Microsoft Edge, Google Chrome oder Brave (Fallback: Standardbrowser)",
    "",
    "HINWEIS ZU WINDOWS SMARTSCREEN / SMART APP CONTROL:",
    "  Falls die Datei ohne oeffentliches CA-Zertifikat veroeffentlicht wurde,",
    "  kann Windows Defender SmartScreen eine Warnung anzeigen:",
    "  'Weitere Informationen' -> 'Trotzdem ausfuehren'.",
    "",
    "FEHLERDIAGNOSE:",
    "  Bei Startproblemen wird ein Diagnoseprotokoll abgelegt unter:",
    "  %LOCALAPPDATA%\GenerationZukunft\startup.log",
    "",
    "LIZENZ:",
    "  PolyForm Noncommercial License 1.0.0 - Jacob Glathe & Team"
)
$ReadmePath = Join-Path $BundleDir "README_WINDOWS.txt"
[System.IO.File]::WriteAllText($ReadmePath, ($ReadmeLines -join "`r`n") + "`r`n", $Utf8NoBom)

# 5. Portables ZIP-Archiv, optionales Inno Setup & SHA256SUMS.txt erzeugen
Write-Host "[5/5] Erstelle portables ZIP-Archiv, Setup-Skript & SHA256SUMS.txt..." -ForegroundColor Cyan
$ZipPath = Join-Path $OutDir "GenerationZukunft_Windows_Portable.zip"
Compress-Archive -Path (Join-Path $BundleDir "*") -DestinationPath $ZipPath -Force

$MainExe = "GenerationZukunft.exe"
$IssPath = Join-Path $OutDir "GenerationZukunft_Setup.iss"
$IssContent = @"
[Setup]
AppId={{8D6B67D9-1B24-4A4E-9A55-7D286B5E8B11}
AppName=Generation Zukunft - Renten-Simulation
AppVersion=$AppVersion
VersionInfoVersion=$AssemblyVersion
AppPublisher=Jacob Glathe & Team (econo=me)
DefaultDirName={autopf}\GenerationZukunft
DefaultGroupName=Generation Zukunft
DisableProgramGroupPage=yes
OutputDir=$OutDir
OutputBaseFilename=GenerationZukunft_Windows_Setup
SetupIconFile=$IconPath
UninstallDisplayIcon={app}\$MainExe
ArchitecturesInstallIn64BitMode=x64compatible
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=lowest

[Files]
Source: "$BundleDir\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\Generation Zukunft"; Filename: "{app}\$MainExe"
Name: "{autodesktop}\Generation Zukunft"; Filename: "{app}\$MainExe"

[Run]
Filename: "{app}\$MainExe"; Description: "Generation Zukunft jetzt starten"; Flags: nowait postinstall skipifsilent
"@
[System.IO.File]::WriteAllText($IssPath, $IssContent, $Utf8NoBom)

$SetupExePath = Join-Path $OutDir "GenerationZukunft_Windows_Setup.exe"
if (-not $SkipInno) {
    $IsccCandidates = @(
        "ISCC.exe",
        "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe",
        "$env:ProgramFiles\Inno Setup 6\ISCC.exe"
    )
    $Iscc = $null
    foreach ($cand in $IsccCandidates) {
        $cmd = Get-Command $cand -ErrorAction SilentlyContinue
        if ($cmd) {
            $Iscc = $cmd.Source
            break
        }
        if (Test-Path $cand) {
            $Iscc = $cand
            break
        }
    }
    if ($Iscc) {
        Write-Host "      Inno Setup gefunden ($Iscc) -> kompiliere $SetupExePath ..." -ForegroundColor Cyan
        & $Iscc $IssPath
        if ($LASTEXITCODE -ne 0 -or -not (Test-Path $SetupExePath)) {
            throw "Inno Setup Kompilierung fehlgeschlagen (Exit-Code $LASTEXITCODE)."
        }
        Invoke-SignExecutable -TargetExe $SetupExePath
    } else {
        Write-Host "      Inno Setup 6 nicht installiert -> optionales Setup.exe uebersprungen." -ForegroundColor DarkGray
    }
}

$ChecksumLines = @()
foreach ($artifact in @($SingleExePath, $ZipPath, $SetupExePath)) {
    if (Test-Path $artifact) {
        $item = Get-Item $artifact
        $sha = (Get-FileHash -Path $artifact -Algorithm SHA256).Hash.ToLowerInvariant()
        $ChecksumLines += "$sha  $($item.Name)"
    }
}
$ChecksumPath = Join-Path $OutDir "SHA256SUMS.txt"
[System.IO.File]::WriteAllText($ChecksumPath, ($ChecksumLines -join "`r`n") + "`r`n", $Utf8NoBom)

Write-Host ""
Write-Host "FERTIG! (v$AppVersion)" -ForegroundColor Green
Write-Host "EINZELNE EXE (sofort versendbar): $SingleExePath" -ForegroundColor Green
Write-Host "ZIP zum Versenden:                $ZipPath"
if (Test-Path $SetupExePath) {
    Write-Host "Inno Setup EXE:                   $SetupExePath" -ForegroundColor Green
}
Write-Host "SHA-256 Pruefsummen:              $ChecksumPath"
Write-Host "Ordner zum Testen:                $BundleDir"
if ($SignMode -eq "CA_OFFIZIELL") {
    Write-Host "Signatur-Status:                  OFFIZIELLES CA-ZERTIFIKAT (Smart App Control OK)" -ForegroundColor Green
} elseif ($SignMode -eq "LOKAL_SELBSTSIGNIERT") {
    Write-Host "Signatur-Status:                  LOKAL SELBST-SIGNIERT (auf diesem PC vertrauenswuerdig)" -ForegroundColor Yellow
} elseif ($SignMode -eq "SIGNIERUNG_PRUEFEN") {
    Write-Host "Signatur-Status:                  PRUEFEN (Warnung beim Signier-Status)" -ForegroundColor Yellow
} else {
    Write-Host "Signatur-Status:                  NICHT SIGNIERT" -ForegroundColor Yellow
}
