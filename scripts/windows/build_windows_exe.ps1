<#
.SYNOPSIS
Erzeugt aus dem WebBundle eine signierte, eigenstaendige GenerationZukunft.exe, ein portables ZIP-Archiv und optional einen Inno-Setup-Installer unter dist\windows\.
#>
param(
    [string]$PfxPath = "",
    [SecureString]$PfxSecurePassword = $null,
    [string]$CertThumbprint = "",
    [switch]$CreateDevCert,
    [switch]$SkipSign
)

$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$WinTargetDir = Join-Path $RootDir "targets\windows"
$OutDir = Join-Path $RootDir "dist\windows"
$BundleDir = Join-Path $OutDir "GenerationZukunft_Windows"

$AppVersion = "1.0.0"
$PkgPath = Join-Path $RootDir "package.json"
if (Test-Path $PkgPath) {
    try {
        $pkg = Get-Content $PkgPath -Raw | ConvertFrom-Json
        if ($pkg.version) { $AppVersion = [string]$pkg.version }
    } catch {}
}
$AssemblyVersion = if ($AppVersion -match '^\d+\.\d+\.\d+$') { "$AppVersion.0" } else { "1.0.0.0" }

Write-Host "=== Generation Zukunft v${AppVersion}: Windows EXE Packaging ===" -ForegroundColor Yellow
if (Test-Path $OutDir) { Remove-Item -Recurse -Force $OutDir }
New-Item -ItemType Directory -Path $BundleDir | Out-Null

$ArtworksDir = Join-Path $RootDir "artworks"

# 1. Web-Build aktualisieren (falls Node/Vite lokal verfuegbar) & WebBundle zusammenstellen
Write-Host "[1/4] Bereite WebBundle vor..." -ForegroundColor Cyan
if ((Get-Command npm -ErrorAction SilentlyContinue) -and (Test-Path (Join-Path $RootDir "package.json")) -and (Test-Path (Join-Path $RootDir "node_modules"))) {
    Push-Location $RootDir
    try {
        npm run build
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
    Get-ChildItem -Path $SourceAssets -File | Copy-Item -Destination $TargetAssets -Force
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

Write-Host "[2/4] Kompiliere GenerationZukunft.exe v$AppVersion..." -ForegroundColor Cyan

if (Test-Path $IconPath) {
    Copy-Item -Path $IconPath -Destination (Join-Path $StagingWeb "favicon.ico") -Force
}

$EmbeddedZip = Join-Path $OutDir "WebBundle.zip"
if (Test-Path $EmbeddedZip) { Remove-Item -Force $EmbeddedZip }
Compress-Archive -Path (Join-Path $StagingWeb "*") -DestinationPath $EmbeddedZip -Force

$ManifestPath = Join-Path $OutDir "app.manifest"
if (Test-Path $ManifestTemplate) {
    $manifestRaw = Get-Content -Path $ManifestTemplate -Raw -Encoding UTF8
    Set-Content -Path $ManifestPath -Value ($manifestRaw.Replace('version="1.0.0.0"', "version=`"$AssemblyVersion`"")) -Encoding UTF8
} else {
    throw "Manifest-Vorlage fehlt: $ManifestTemplate"
}

$AssemblyInfoPath = Join-Path $OutDir "AssemblyInfo.cs"
$AssemblyInfoCode = @"
using System.Reflection;
using System.Runtime.InteropServices;

[assembly: AssemblyTitle("Generation Zukunft - Renten-Simulation")]
[assembly: AssemblyDescription("Interaktive Simulation zur deutschen Rentenversicherung (econo=me)")]
[assembly: AssemblyProduct("Generation Zukunft")]
[assembly: AssemblyCompany("Jacob Glathe & Team (econo=me)")]
[assembly: AssemblyCopyright("Copyright (c) Jacob Glathe & Team")]
[assembly: ComVisible(false)]
[assembly: AssemblyVersion("$AssemblyVersion")]
[assembly: AssemblyFileVersion("$AssemblyVersion")]
"@
Set-Content -Path $AssemblyInfoPath -Value $AssemblyInfoCode -Encoding UTF8

$NetDir = Split-Path -Parent $CscExe
$CompArgs = @(
    "/nologo",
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
                Set-AuthenticodeSignature -FilePath $TargetExe -Certificate $cert -HashAlgorithm SHA256 -TimestampServer "https://timestamp.digicert.com" | Out-Null
                $script:SignMode = "CA_OFFIZIELL"
            }
        }
    } catch {
        Write-Host "      Hinweis: Signierung uebersprungen ($($_.Exception.Message))" -ForegroundColor DarkYellow
    }
}

Write-Host "[3/4] Signiere GenerationZukunft.exe (SHA-256)..." -ForegroundColor Cyan
Invoke-SignExecutable -TargetExe $SingleExePath
Copy-Item -Path $SingleExePath -Destination (Join-Path $BundleDir "GenerationZukunft.exe") -Force

# 4. Portables ZIP-Archiv & optionales Inno Setup erzeugen
Write-Host "[4/4] Erstelle portables ZIP-Archiv & Setup-Skript..." -ForegroundColor Cyan
$ZipPath = Join-Path $OutDir "GenerationZukunft_Windows_Portable.zip"
Compress-Archive -Path (Join-Path $BundleDir "*") -DestinationPath $ZipPath -Force

$MainExe = "GenerationZukunft.exe"
$IssPath = Join-Path $OutDir "GenerationZukunft_Setup.iss"
$IssContent = @"
[Setup]
AppName=Generation Zukunft - Renten-Simulation
AppVersion=$AppVersion
AppPublisher=Jacob Glathe & Team (econo=me)
DefaultDirName={autopf}\GenerationZukunft
DefaultGroupName=Generation Zukunft
OutputDir=$OutDir
OutputBaseFilename=GenerationZukunft_Windows_Setup
SetupIconFile=$IconPath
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
Set-Content -Path $IssPath -Value $IssContent -Encoding UTF8

$IsccCandidates = @(
    "ISCC.exe",
    "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe",
    "$env:ProgramFiles\Inno Setup 6\ISCC.exe"
)
$Iscc = $IsccCandidates | Where-Object { Get-Command $_ -ErrorAction SilentlyContinue } | Select-Object -First 1
$SetupExePath = Join-Path $OutDir "GenerationZukunft_Windows_Setup.exe"
if ($Iscc) {
    Write-Host "      Inno Setup gefunden -> kompiliere $SetupExePath ..." -ForegroundColor Cyan
    & $Iscc $IssPath
    Invoke-SignExecutable -TargetExe $SetupExePath
}

Write-Host ""
Write-Host "FERTIG!" -ForegroundColor Green
Write-Host "EINZELNE EXE (sofort versendbar): $SingleExePath" -ForegroundColor Green
Write-Host "ZIP zum Versenden:                $ZipPath"
Write-Host "Ordner zum Testen:                $BundleDir"
if (Test-Path $SetupExePath) {
    Write-Host "Inno Setup EXE:                   $SetupExePath" -ForegroundColor Green
}
if ($SignMode -eq "CA_OFFIZIELL") {
    Write-Host "Signatur-Status:                  OFFIZIELLES CA-ZERTIFIKAT (Smart App Control OK)" -ForegroundColor Green
} elseif ($SignMode -eq "LOKAL_SELBSTSIGNIERT") {
    Write-Host "Signatur-Status:                  LOKAL SELBST-SIGNIERT (auf diesem PC vertrauenswuerdig)" -ForegroundColor Yellow
}
