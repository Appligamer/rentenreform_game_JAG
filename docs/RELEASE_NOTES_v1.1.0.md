# Generation Zukunft v1.1.0

Interaktive Simulation zur deutschen Rentenversicherung im Kontext des Bundeswettbewerbs **econo=me** (*Rente gut, alles gut?*).

## Highlights in v1.1.0

### Windows Standalone EXE (ueberarbeitet & automatisch geprueft)
- **Zuverlaessiger Loopback-Server (`TcpListener`):** Ersetzt `HttpListener` in `targets/windows/src/LauncherHost.cs` durch `TcpListener` auf `127.0.0.1:0` mit bis zu 16 parallelen Verbindungen. Verhindert *Access Denied*-Fehler auf Schul- und Behoerden-PCs ohne Admin-Rechte.
- **Kein vorzeitiger Server-Abbruch:** Erkennt Chromium-/Edge-Handoffs ueber die Profil-`lockfile` und haelt den lokalen Server aktiv, solange das Spiel-Fenster geoeffnet ist.
- **Atomares Entpacken & Virenscanner-Schutz:** Versioniertes `AppFiles_<hash>`-Verzeichnis mit Temp-Staging und automatischer Bereinigung alter Versionen.
- **Scharfe Darstellung & Fehlerdiagnose:** `PerMonitorV2`-DPI-Awareness und `longPathAware` im Windows-Manifest sowie Fehlerprotokoll unter `%LOCALAPPDATA%\GenerationZukunft\startup.log`.
- **Integrierter Selbsttest (`--self-test`):** Jede gebaute `GenerationZukunft.exe` wird in GitHub Actions vollautomatisch headless gestartet und auf eingebettetes `WebBundle`, `GET`/`HEAD`/`POST`/`404`/Path-Traversal und SPA-Fallback geprueft.
- **Release-Artefakte:** `GenerationZukunft.exe`, `GenerationZukunft_Windows_Portable.zip` (inkl. `README_WINDOWS.txt` & `GenerationZukunft_Windows.bat`), `GenerationZukunft_Windows_Setup.exe` (Inno Setup 6) und `SHA256SUMS.txt`.

### Neue Spielfunktionen
- **Einstellungsmenue:** Steuerung fuer Runden-Rueckmeldungen, Soundeffekte, Haptik und Gesamt-Rundenzahl (`10` bis `40` Runden, Standard `19`).
- **Runden-Rueckmeldungs-Popup:** Zeigt nach jeder Entscheidung die Reaktion von Jugend/Erwerbstaetigen und Senioren/Rentnern sowie alle Kennzahlen in konsistenter `de-DE`-Formatierung.
- **Dynamische Kampagnenlaenge & Nach-2045-Stabilisierung:** Zieljahr, Diagramm-Achse, Score und Hinweistexte passen sich an die gewaehlte Rundenzahl an.

### Apple (macOS & iOS/iPadOS) & Sicherheit
- **Liquid Glass `AppIcon.icon`** fuer Standard, Dunkel, Clear und Tinted.
- **Verschaerfte macOS Release-Entitlements** (App Sandbox aktiv) und gehaerteter Loopback-Server.
- **0 bekannte Sicherheitsluecken** im Web-Abhaengigkeits-Audit.

## Downloads
- **Windows (einzelne Datei):** `GenerationZukunft.exe`
- **Windows (portables ZIP):** `GenerationZukunft_Windows_Portable.zip`
- **Windows (Installer):** `GenerationZukunft_Windows_Setup.exe`
- **macOS (Universal Binary):** `GenerationZukunft_macOS.app.zip`
- **Pruefsummen:** `SHA256SUMS.txt`

## Hinweis zu Windows SmartScreen / Smart App Control
Falls die Release-EXE ohne oeffentlich vertrauenswuerdiges CA-Zertifikat veroeffentlicht wird, kann Windows beim ersten Start eine SmartScreen-Warnung anzeigen: **Weitere Informationen -> Trotzdem ausfuehren**.
