# Generation Zukunft v1.1.0

Interaktive Simulation zur deutschen Rentenversicherung im Kontext des Bundeswettbewerbs **econo=me** (*Rente gut, alles gut?*).

## Highlights in v1.1.0

### Android APK (neu, Android 6.0 bis 15 / API 23-35)
- **Komplett offline ohne `INTERNET`-Berechtigung:** Natives Kotlin-WebView-Projekt (`targets/android/`) mit Google **`WebViewAssetLoader`** (`https://appassets.androidplatform.net/assets/web/index.html`).
- **Rueckwaertskompatibel:** `minSdk = 23` (Android 6.0) bis `targetSdk = 35` (Android 15), Edge-to-Edge-Insets mit Display-Cutout-Schutz, Predictive Back, `onRenderProcessGone`-Absturzrecovery, Legacy-`shouldOverrideUrlLoading`-Fallback sowie Play-Store-Update-Hinweis bei veralteter System-WebView.
- **Passende App-Icons fuer alle Android-Versionen:** Adaptive Icon (Android 8+), Monochrome Icon (Android 13+) und anti-aliased Legacy-PNG-Mipmaps (`mdpi` bis `xxxhdpi`, Android 6.0-7.1).
- **Direkt installierbar:** Automatischer Build in GitHub Actions (Release-Keystore ueber Secrets oder direkt installierbare Debug-Signatur) inkl. `SHA256SUMS.txt`.

### Windows Standalone EXE (ueberarbeitet & automatisch geprueft)
- **Zuverlaessiger Loopback-Server (`TcpListener`):** Ersetzt `HttpListener` in `targets/windows/src/LauncherHost.cs` durch `TcpListener` auf `127.0.0.1:0` mit bis zu 16 parallelen Verbindungen. Verhindert *Access Denied*-Fehler auf Schul- und Behoerden-PCs ohne Admin-Rechte.
- **Kein vorzeitiger Server-Abbruch:** Erkennt Chromium-/Edge-Handoffs ueber die Profil-`lockfile` und haelt den lokalen Server aktiv, solange das Spiel-Fenster geoeffnet ist.
- **Atomares Entpacken & Virenscanner-Schutz:** Versioniertes `AppFiles_<hash>`-Verzeichnis mit Temp-Staging und automatischer Bereinigung alter Versionen.
- **Scharfe Darstellung & Fehlerdiagnose:** `PerMonitorV2`-DPI-Awareness und `longPathAware` im Windows-Manifest sowie Fehlerprotokoll unter `%LOCALAPPDATA%\GenerationZukunft\startup.log`.
- **Integrierter Selbsttest (`--self-test`):** Jede gebaute `GenerationZukunft.exe` wird headless auf eingebettetes `WebBundle`, `GET`/`HEAD`/`POST`/`404`/Path-Traversal und SPA-Fallback geprueft.
- **Release-Artefakte:** `GenerationZukunft.exe`, `GenerationZukunft_Windows_Portable.zip` (inkl. `README_WINDOWS.txt` & `GenerationZukunft_Windows.bat`), `GenerationZukunft_Windows_Setup.exe` (Inno Setup 6) und `SHA256SUMS.txt`.

### Neue Spielfunktionen
- **Einstellungsmenue:** Steuerung fuer Runden-Rueckmeldungen, Soundeffekte, Haptik und Gesamt-Rundenzahl (`10` bis `40` Runden, Standard `19`).
- **Runden-Rueckmeldungs-Popup:** Zeigt nach jeder Entscheidung die Reaktion von Jugend/Erwerbstaetigen und Senioren/Rentnern sowie alle Kennzahlen in konsistenter `de-DE`-Formatierung.
- **Dynamische Kampagnenlaenge & Nach-2045-Stabilisierung:** Zieljahr, Diagramm-Achse, Score und Hinweistexte passen sich an die gewaehlte Rundenzahl an.

### Apple (macOS & iOS/iPadOS), Abhängigkeiten & Sicherheit
- **Liquid Glass `AppIcon.icon`** fuer Standard, Dunkel, Clear und Tinted.
- **Verschaerfte macOS Release-Entitlements** (App Sandbox aktiv) und gehaerteter Loopback-Server.
- **`npm`-Kompatibilitaet:** `esbuild` auf `^0.28.0` angehoben (passend zu `vite@8.4.6` und `tsx@4.23.16`); `0` bekannte Sicherheitsluecken im Abhängigkeits-Audit.

## Downloads
- **Android (APK, Android 6.0-15):** `GenerationZukunft_Android.apk`
- **Windows (einzelne Datei):** `GenerationZukunft.exe`
- **Windows (portables ZIP):** `GenerationZukunft_Windows_Portable.zip`
- **Windows (Installer):** `GenerationZukunft_Windows_Setup.exe`
- **macOS (Universal Binary):** `GenerationZukunft_macOS.app.zip`
- **Pruefsummen:** `SHA256SUMS.txt`

## Hinweise zur Installation
- **Windows SmartScreen / Smart App Control:** Falls die Release-EXE ohne oeffentlich vertrauenswuerdiges CA-Zertifikat veroeffentlicht wird, beim ersten Start ggf. **Weitere Informationen -> Trotzdem ausfuehren** klicken.
- **Android Sideloading:** Installation aus unbekannten Quellen fuer den Browser/Dateimanager einmalig erlauben; danach startet die App komplett offline.
