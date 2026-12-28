# Generation Zukunft - Renten-Simulation (`econo=me`)

Plattformübergreifendes Simulations- und Strategiespiel zur deutschen Rentenversicherung, dem **Rentenpaket II (Haltelinie 48 %)** und dem **Generationenkapital (Aktienrente)**, entwickelt von **Jacob Glathe & Team** für **macOS**, **iOS/iPadOS**, **Android**, **Windows** und **Web**.

<p>
  <a href="Protocoll.md">
    <img src="https://img.shields.io/badge/Entwicklungsprotokoll-Protocoll.md-f59e0b?style=for-the-badge&labelColor=18181b&logo=readthedocs&logoColor=f59e0b" height="32" alt="Entwicklungsprotokoll (Protocoll.md)" />
  </a>
  &nbsp;&nbsp;&nbsp;
  <a href="LICENSE.md">
    <img src="https://img.shields.io/badge/Lizenz-PolyForm_Noncommercial_1.0.0-2563eb?style=for-the-badge&labelColor=18181b&logo=opensourceinitiative&logoColor=ffffff" height="32" alt="Lizenz: PolyForm Noncommercial 1.0.0" />
  </a>
</p>

<p>
  <a href="#macos--ios--ipados-xcode--native-app">
    <img src="https://img.shields.io/badge/macOS-Native_.app_%2F_Xcode-27272a?style=for-the-badge&labelColor=18181b&logo=apple&logoColor=ffffff" height="28" alt="macOS Native App und Xcode" />
  </a>
  &nbsp;&nbsp;&nbsp;
  <a href="GenerationZukunft_iOS.xcodeproj">
    <img src="https://img.shields.io/badge/iOS_%26_iPadOS-Xcode-27272a?style=for-the-badge&labelColor=18181b&logo=apple&logoColor=ffffff" height="28" alt="iOS und iPadOS Xcode" />
  </a>
  &nbsp;&nbsp;&nbsp;
  <a href="#android-apk-erstellen-android-60-15">
    <img src="https://img.shields.io/badge/Android-APK_(API_23--35)-27272a?style=for-the-badge&labelColor=18181b&logo=android&logoColor=3ddc84" height="28" alt="Android APK Build" />
  </a>
  &nbsp;&nbsp;&nbsp;
  <a href="#windows-eine-versandfertige-signierte-exe-erstellen-schritt-für-schritt">
    <img src="https://img.shields.io/badge/Windows-.exe_%2F_.bat-27272a?style=for-the-badge&labelColor=18181b&logo=windows&logoColor=ffffff" height="28" alt="Windows .exe Build" />
  </a>
  &nbsp;&nbsp;&nbsp;
  <a href="web/src">
    <img src="https://img.shields.io/badge/Web--App-web%2Fsrc-27272a?style=for-the-badge&labelColor=18181b&logo=react&logoColor=61dafb" height="28" alt="Web-App Quellcode" />
  </a>
</p>

<p>
  <a href="docs/graphic_designer_briefing.md">
    <img src="https://img.shields.io/badge/Design-Grafik--Briefing-27272a?style=for-the-badge&labelColor=18181b&logo=figma&logoColor=ffffff" height="28" alt="Grafik-Briefing" />
  </a>
  &nbsp;&nbsp;&nbsp;
  <a href=".github/workflows/main.yml">
    <img src="https://img.shields.io/badge/CI_%2F_CD-GitHub_Actions-27272a?style=for-the-badge&labelColor=18181b&logo=githubactions&logoColor=ffffff" height="28" alt="GitHub Actions CI/CD" />
  </a>
</p>

---

## Schnellzugriff & Wichtigste Projekt-Infos

| Bereich | Datei / Pfad | Zweck & Hinweise |
| :--- | :--- | :--- |
| **Entwicklungsprotokoll** | [`Protocoll.md`](Protocoll.md) | Vollständiges Änderungs- & Commit-Protokoll (täglich aktualisiert) |
| **Lizenz** | [`LICENSE.md`](LICENSE.md) | **PolyForm Noncommercial 1.0.0** (nur nicht-kommerzielle Nutzung; Kontakt: `jcob.glathe@gmail.com`) |
| **macOS App (Xcode)** | [`GenerationZukunft_macOS.xcodeproj`](GenerationZukunft_macOS.xcodeproj) | Natives AppKit-macOS-Projekt (Schema `GenerationZukunft_macOS`, macOS 12.0+, Team `Y4K9X2HCX2`) |
| **iOS & iPadOS (Xcode)** | [`GenerationZukunft_iOS.xcodeproj`](GenerationZukunft_iOS.xcodeproj) | Natives UIKit-iPhone/iPad-Projekt (Schema `GenerationZukunft_iOS`, iOS 15.0+, `TARGETED_DEVICE_FAMILY = 1,2`) |
| **Android APK (Gradle)** | [`targets/android/`](targets/android) & [`scripts/android/build_android_apk.sh`](scripts/android/build_android_apk.sh) | Natives Kotlin-WebView-Projekt (Android 6.0 bis 15 / API 23-35, `WebViewAssetLoader`, komplett offline) |
| **Windows 1-Klick-Starter** | [`GenerationZukunft_Windows.bat`](GenerationZukunft_Windows.bat) | Direkter Windows-Starter (nutzt `dist\windows\GenerationZukunft.exe`, WebBundle oder Vite-Dev) |
| **Windows .exe Builder** | [`scripts/windows/build_windows_exe.ps1`](scripts/windows/build_windows_exe.ps1) | Erzeugt autarke `dist/windows/GenerationZukunft.exe` aus [`targets/windows/`](targets/windows) |
| **Web-Simulation** | [`web/src/`](web/src) | React + TypeScript + Tailwind Simulationskern (Web-Build nach [`web/dist/`](web/dist)) |
| **Plattform-Targets** | [`targets/`](targets) | Native Targets: [`targets/apple-shared/`](targets/apple-shared), [`targets/macos/`](targets/macos), [`targets/ios/`](targets/ios), [`targets/android/`](targets/android), [`targets/windows/`](targets/windows) |
| **Build- & Start-Skripte** | [`scripts/`](scripts) | `build-web-and-sync.sh`, `macos/build_macos_app.sh`, `macos/start_dev_mac.command`, `ios/start_simulator_ios.command`, `android/build_android_apk.sh`, `windows/build_windows_exe.ps1` |
| **Grafik & Artworks** | [`artworks/`](artworks) & [`docs/graphic_designer_briefing.md`](docs/graphic_designer_briefing.md) | Grafik-Slots (`HandDrawnFrame`) & Designer-Briefing |
| **Archiv** | [`archive/flutter_prototype/`](archive/flutter_prototype) | Historischer Flutter-/C++-Desktop-Prototyp (nicht mehr aktiver Build-Pfad) |

---

## Entwicklungsprotokoll (`Protocoll.md`)

<details open>
<summary><strong>Aktueller Stand (2026-12-28, Release v1.1.0) - Vollständiges Protokoll öffnen: <a href="Protocoll.md">Protocoll.md</a></strong></summary>

- **Einstellungsmenü, Runden-Rückmeldungs-Popup & variable Rundenzahl (10-40):** Dynamisches Zieljahr, Bevölkerungsreaktionen, konsistente `de-DE`-Formatierung und stabiler Nach-2039-Gleitpfad (`47,1 %` ab 2046).
- **Natives Android-Target (`targets/android/`):** Offline-APK (`GenerationZukunft_Android.apk`) für **Android 6.0 bis 15 (API 23-35)** via `WebViewAssetLoader`, Adaptive + Legacy-PNG-Icons, Edge-to-Edge, Predictive Back, automatischem CI-Job und Release-Upload.
- **Windows-EXE Perfektionierung & WebBundle-Parität:** `TcpListener`-Loopback-Server ohne Admin-Rechte, `--self-test`, `PerMonitorV2`-DPI-Awareness, `SHA256SUMS.txt`, `esbuild@^0.28.0`-Fix für `npm` sowie bitgleiche Synchronität zwischen `web/dist/`, macOS, iOS und Android (`npm run build:sync`).

**[Komplette Historie ab 2026-10-20 in `Protocoll.md` lesen](Protocoll.md)**

</details>

---

## macOS & iOS / iPadOS (Xcode & Native App)

Das Projekt enthält ein vorkompiliertes Offline-`WebBundle` und einen lokalen Loopback-Server + `BundleSchemeHandler`-Fallback (`app://local/index.html`).

1. **WebBundle aktuell halten:**
   ```bash
   npm run build:sync
   ```
2. **Direkt in Xcode starten:**
   - **macOS:** **`GenerationZukunft_macOS.xcodeproj`** -> Schema **`GenerationZukunft_macOS`** -> **My Mac** (strikt macOS-only, erzeugt `GenerationZukunft.app` mit nativem AppKit-Fenster, Toolbar und `Cmd+R` / `Cmd+E`)
   - **iOS & iPadOS:** **`GenerationZukunft_iOS.xcodeproj`** -> Schema **`GenerationZukunft_iOS`** -> **iPhone / iPad Simulator** oder angeschlossenes iPhone/iPad (ab iOS 15.0)
3. **Oder fertiges Universal-App-Bundle (.app) für macOS direkt bauen:**
   ```bash
   bash scripts/macos/build_macos_app.sh
   ```
   Ergebnis: `dist/macos/GenerationZukunft.app` (Universal Binary `arm64 + x86_64`).
4. **Schnellstart im Finder / Terminal:**
   - macOS Dev-/Offline-Starter: `scripts/macos/start_dev_mac.command`
   - iOS Simulator-Starter: `scripts/ios/start_simulator_ios.command`

---

## Android APK erstellen (Android 6.0-15)

Das native Android-Projekt unter **`targets/android/`** (`com.appligamer.rentenreformgamejag`, `minSdk = 23`, `targetSdk = 35`) lädt das eingebettete `WebBundle` vollständig offline über Google **`WebViewAssetLoader`** (ohne `INTERNET`-Berechtigung, mit Adaptive Icon für Android 8+ / Monochrome für Android 13+, Legacy-PNG-Icons für Android 6-7.1, Edge-to-Edge-Insets und Predictive Back).

1. **Automatisch per GitHub Actions (empfohlen):**
   Beim Push eines Versions-Tags (`v*`) oder manuellem Start von **Actions -> Build Web, macOS, iOS, Android & Windows** wird `GenerationZukunft_Android.apk` automatisch gebaut und im Release veröffentlicht (inkl. `SHA256SUMS.txt`).
   - Falls die GitHub-Secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` und `ANDROID_KEY_PASSWORD` gesetzt sind, wird mit dem Release-Keystore signiert; ansonsten entsteht eine direkt installierbare debug-signierte APK.
2. **Lokal auf Linux/macOS (Java 17 + Android SDK + Gradle 8.9):**
   ```bash
   npm run build:sync
   bash scripts/android/build_android_apk.sh
   ```
   Ergebnis: **`dist/android/GenerationZukunft_Android.apk`** und **`dist/android/SHA256SUMS.txt`** (optional `--debug` für einen Debug-Build).
3. **Hinweis für ältere Android-Geräte (6.0-7.1):**
   Sollte die vorinstallierte System-WebView zu alt für moderne JavaScript-Module sein, weist die App im Fehlerbildschirm direkt auf das Update von **Android System WebView / Chrome** im Play Store hin.

---

## Windows: Eine versandfertige, signierte `.exe` erstellen (Schritt-für-Schritt)

### Autarkes Build-Skript mit Windows-Bordmitteln

Das Skript **`scripts\windows\build_windows_exe.ps1`** automatisiert jeden Release-Build für aktuelle **und zukünftige Versionen**:
- Liest die Versionsnummer automatisch aus `package.json` (und baut bei installiertem `node_modules` automatisch neu via `npm run build`, sonst über das aktuelle `WebBundle`).
- Kompiliert den separaten C#-Host (`targets\windows\src\LauncherHost.cs`), das Manifest (`targets\windows\resources\app.manifest`), das mehrstufige App-Icon (`targets\windows\resources\app_icon.ico`, `16x16` bis `256x256`) und das `WebBundle` in **eine einzige autarke `GenerationZukunft.exe`**.
- **Signiert automatisch (SHA-256 Authenticode):**
  1. Wenn du ein offizielles Code-Signing-Zertifikat besitzt (`code-signing.pfx` im Hauptordner/in `scripts\windows\`, per `-PfxPath`, oder installiert im Windows-Zertifikatsspeicher), signiert das Skript automatisch damit inkl. Timestamp (`https://timestamp.digicert.com`).
  2. Falls (noch) kein offizielles Zertifikat vorhanden ist, erstellt und nutzt das Skript automatisch ein lokales Code-Signing-Zertifikat (`CN=Jacob Glathe (Generation Zukunft Local)`) für deinen PC.

#### Ausführung in Windows PowerShell:
```powershell
cd "$HOME\rentenreform_game_JAG"
powershell -ExecutionPolicy Bypass -File scripts\windows\build_windows_exe.ps1
```

*(Mit eigenem offiziellen Zertifikat - Passwortabfrage erfolgt sicher per `SecureString`:)*
```powershell
powershell -ExecutionPolicy Bypass -File scripts\windows\build_windows_exe.ps1 -PfxPath "C:\Pfad\mein_cert.pfx"
```

#### Ergebnis im Ordner `dist\windows\`:
- **`dist\windows\GenerationZukunft.exe`** -> Eine einzige, eigenständige `.exe`-Datei (mit App-Icon in Explorer & Taskleiste, `TcpListener`-Loopback-Server ohne Admin-Rechte, `--self-test`-geprüft).
- **`dist\windows\GenerationZukunft_Windows_Portable.zip`** -> Versandfertige ZIP-Datei (inkl. `GenerationZukunft.exe`, `GenerationZukunft_Windows.bat` und `README_WINDOWS.txt`).
- **`dist\windows\GenerationZukunft_Windows_Setup.exe`** -> Inno-Setup-Installer (automatisch in GitHub Releases bzw. lokal sofern Inno Setup 6 installiert ist).
- **`dist\windows\SHA256SUMS.txt`** -> SHA-256-Prüfsummen aller erzeugten Windows-Artefakte.

*(Für ein automatisches GitHub Release inkl. Windows-`.exe`, Installer, macOS-`.app.zip` und `SHA256SUMS.txt` genügt das Setzen und Pushen eines Versions-Tags wie `v1.1.0` — die Release-Notes liegen unter [`docs/RELEASE_NOTES_v1.1.0.md`](docs/RELEASE_NOTES_v1.1.0.md).)*

---

### Wichtig zu Windows 11 "Smart App Control" (App-Steuerung) & Signierung

- **Warum blockiert Windows 11 Smart App Control selbst gebaute `.exe`-Dateien?**  
  Smart App Control (in Windows 11 22H2+ ab Werk aktiv) blockiert **jede** `.exe`, die nicht von einer **öffentlich vertrauenswürdigen Zertifizierungsstelle (CA)** digital signiert ist oder noch keine weltweite Microsoft-Cloud-Reputation besitzt. Eine kostenlose Selbst-Signatur (`New-SelfSignedCertificate`) vertraut die `.exe` nur auf deinem eigenen PC, **nicht** auf fremden Windows-11-PCs mit aktivem Smart App Control.
- **Wie die `.exe` auf ALLEN fremden Windows-11-PCs sofort ohne Blockierung startet:**
  1. **Für offiziellen Release / Wettbewerb (Empfohlen):** Signiere über ein echtes Code-Signing-Zertifikat (z. B. **Microsoft Azure Trusted Signing** oder **Certum Open Source / SimplySign**) und übergib es per `-PfxPath` oder Zertifikatsspeicher an `scripts\windows\build_windows_exe.ps1`.
  2. **Alternativ auf einem eigenen Test-PC:** Unter *Windows-Sicherheit -> App- & Browsersteuerung -> Einstellungen für Smart App Control* prüfen.

---

### Bei späteren Updates (Zukünftige Versionen bauen)
1. Versionsnummer in `package.json`, `targets/macos/Configs/AppInfo.xcconfig`, `GenerationZukunft_iOS.xcodeproj/project.pbxproj` und `targets/android/app/build.gradle.kts` (`versionCode`) erhöhen (aktuell **`1.1.0`**).
2. `npm run build:sync` ausführen (baut `web/dist` und spiegelt bitgleich in die macOS-, iOS- und Android-`WebBundle`-Ordner).
3. `powershell -ExecutionPolicy Bypass -File scripts\windows\build_windows_exe.ps1` (Windows), `bash scripts/android/build_android_apk.sh` (Android) bzw. `bash scripts/macos/build_macos_app.sh` (macOS) ausführen — oder ein Git-Tag `vX.Y.Z` pushen, damit GitHub Actions automatisch alle Artefakte baut und das Release veröffentlicht.

---

## Web-Entwicklung (Browser)

```bash
npm install
npm run dev
```
Öffnet die Live-Simulation unter `http://localhost:3000`.

## License

This project is licensed under the **PolyForm Noncommercial License 1.0.0** - see the [LICENSE.md](LICENSE.md) file for details.

* **Personal & Educational Use:** Free to use, modify, and share for non-commercial purposes.
* **Commercial Use:** Strictly prohibited without prior written permission. For commercial licensing inquiries, please contact jcob.glathe@gmail.com
