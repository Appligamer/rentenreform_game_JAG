# Entwicklungs- und Änderungsprotokoll (`Protocoll.md`)

**Projekt:** `Generation Zukunft` (`pension_game_simulation`) - Bundeswettbewerb **econo=me** (*"Rente gut, alles gut?"*)  
**Repository:** `https://github.com/Appligamer/rentenreform_game_JAG`  
**Protokollregel:** Für jeden Kalendertag existiert **genau ein Abschnitt** (`## YYYY-MM-DD`). Alle Änderungen am selben Tag werden direkt in den bestehenden Abschnitt des jeweiligen Tages eingepflegt; erst an einem neuen Kalendertag wird oben ein neuer Tagesabschnitt angelegt.

---

## 2026-12-28

### Behebung aller Audit-Befunde (HOCH & MITTEL)
- **Ausfuehrungsrechte, Zeilenumbrueche & CI (`.github/workflows/main.yml`, `scripts/*`, `GenerationZukunft_Windows.bat`):**
  - `chmod +x` (`0755`) fuer `scripts/build-web-and-sync.sh`, `scripts/macos/build_macos_app.sh`, `scripts/macos/start_dev_mac.command` und `scripts/ios/start_simulator_ios.command` gesetzt.
  - `GenerationZukunft_Windows.bat` und `scripts/windows/build_windows_exe.ps1` gemaess `.gitattributes` auf `CRLF` konvertiert.
  - `.github/workflows/main.yml`: macOS-Runner fuer `AppIcon.icon` (Xcode 26+) auf `macos-26` gepinnt.
- **Apple macOS & iOS Haertung (`targets/ios/Resources/Info.plist`, `targets/macos/Entitlements/*`, `targets/apple-shared/BundleSchemeHandler.swift`, `GenerationZukunft_iOS.xcscheme`):**
  - `CFBundleIconName = AppIcon` explizit in `targets/ios/Resources/Info.plist` ergaenzt; `<BuildableProductRunnable>` in `ProfileAction` von `GenerationZukunft_iOS.xcscheme` nachgezogen.
  - `Release.entitlements` mit App Sandbox (`true`), `files.user-selected.read-write` (fuer `NSSavePanel`) und ohne `allow-unsigned-executable-memory` von `DebugProfile.entitlements` getrennt.
  - `BundleSchemeHandler.swift`: `DispatchSemaphore(value: 16)`-Limit fuer Client-Sockets, `Access-Control-Allow-Origin: *` entfernt, HTTP-Methoden auf `GET`/`HEAD`/`OPTIONS` (`405`), UTF-8-/Pfad-Checks (`400`), Header-Limit (`431`), `resolvingSymlinksInPath()` + `!isDir`-Pruefung, `fonts.gstatic.com`-Stripping im Offline-Fallback, opakes `"Script error."`-Handling als `warn` sowie Wiederverwendung der iOS-`HapticBridge`-Generatoren.
  - `scripts/macos/start_dev_mac.command`: `exit 0` nach Start der kompilierten macOS-App (kein Doppelstart) und Socket-`bind`-Check bei der Portwahl.
- **Windows-Launcher & EXE-Packaging (`GenerationZukunft_Windows.bat`, `scripts/windows/build_windows_exe.ps1`, `targets/windows/src/LauncherHost.cs`):**
  - `GenerationZukunft_Windows.bat`: `enabledelayedexpansion` entfernt (Pfade mit `!`), `HEAD`/`405`/`400`/`404`-Handling nachgezogen. Der Fallback-HTTP-Server per PowerShell blieb bewusst erhalten, damit der Windows-Starter auch ohne vorherige `.exe`-Kompilierung funktioniert.
  - `build_windows_exe.ps1`: Klartext-`-PfxPassword` und `Exportable`-Flag entfernt, Self-Signed-Zertifikat auf explizites `-CreateDevCert` umgestellt, `X509Store` per `finally`/`Dispose()` geschlossen und doppeltes `WebBundle/` aus der portablen ZIP/Setup-Staging (`_web_staging`) entfernt.
  - `LauncherHost.cs`: Single-Instance-Mutex mit `active_port.txt`, SHA-256-gesteuertes Entpacken mit Alt-Asset-Bereinigung (`.bundle_hash`), `HEAD`/`405`/`400`/`404`-Handling.
- **Web-UI & Simulation (`Navbar.tsx`, `HandDrawnFrame.tsx`, `usePensionGame.ts`, `ConsoleLogOverlayTab.tsx`, `InteractiveTutorialDock.tsx`, `difficultyConfig.ts`, `gameBalanceEngine.ts`, `pensionEngine.ts`, `cardsData.ts`, `types.ts`):**
  - `Navbar.tsx`: `py-0.2` auf `py-0.5` korrigiert; `HandDrawnFrame.tsx`: eindeutige SVG-IDs per `useId()` und State-Reset bei `assetPath`-Wechsel; `usePensionGame.ts`: `Map`-Timer-Cleanup in `dismissToast`; `ConsoleLogOverlayTab.tsx`: `localStorage`-Probe in `useEffect` und `envSnapshot`-Abhaengigkeit auf `entries`; `InteractiveTutorialDock.tsx`: redundantes `MotionConfig` entfernt.
  - `difficultyConfig.ts`: `hardcore` strenger als `hard` (`ratePenaltyThreshold: 19.8`, `youthPenaltyMultiplier: 10.0`).
  - `gameBalanceEngine.ts`, `types.ts`, `pensionEngine.ts`, `cardsData.ts`: `Math.max` fuer `marketBoostPercent`, ehrliche `marketNote` bei Boost-Override, `oneTimeFederalSubsidyStepMrd` umbenannt, `currentPensionValue` auf `42.52` EUR (DRV Juli 2026) inkl. neu kalibriertem `GRV_EXPENSE_CALIBRATION = 1.1236` aktualisiert, doppelte Beitragssatz-Entlastung auf `card_retirement_68` entfernt.
- **Build & Zweifache Diagnose (beide Laeufe erfolgreich):**
  - `npm run build:sync` (`web/dist`: `index.html` 2,20 kB, CSS 55,47 kB, JS 774,21 kB) gebaut und bitgleich nach `targets/macos/Resources/WebBundle` und `targets/ios/Resources/WebBundle` synchronisiert (`diff -qr` fehlerfrei).
  - Zweimal geprueft: `test -x` & `bash -n` (alle 4 Shell-/Command-Skripte), Zeilenumbrueche (`CRLF` fuer `.bat`/`.ps1`, `LF` fuer `.sh`/`.command`), `tsc --noEmit` inkl. `--noUnusedLocals --noUnusedParameters`, XML/Plist/JSON/XIB/Scheme-Validierung, Klammer-Checks fuer Swift/C#, `bun audit` (148 Pakete, 0 Schwachstellen) sowie Build-/Lint-Check.
  - Simulations-Verifikation: 2027-Basisbeitragssatz unveraendert (`39,32 EUR / 1,215 = 19,43 %` vs. `42,52 EUR / 1,1236 = 19,43 %`); 2033-Schock mit aktivem Tech-Boom liefert `9,8 %` samt angepasster `marketNote`; `Math.max` fuer `marketBoostPercent` bestaetigt.
  - Einziger `innerHTML`-Grep-Treffer ist der per `escapeHtml` abgesicherte Fehler-Fallback in `BundleSchemeHandler.swift`.
  - Offene Umgebungsgrenzen: `xcodebuild`, `actool`, `swiftc`, `csc.exe` und direkter Git-Push sind in der Linux-Sandbox nicht verfuegbar (native Builds laufen ueber GitHub Actions / lokales Xcode & Windows).

### Einstellungsmenue, Runden-Rueckmeldungs-Popup & variable Rundenzahl (10-40)
- **Einstellungs-Persistenz & Button (`web/src/utils/settings.ts`, `web/src/components/Navbar.tsx`, `web/src/utils/soundEffects.ts`, `web/src/App.tsx`):**
  - `gz_settings_v1` in `localStorage` (`try/catch`-geschuetzt) speichert `showTurnFeedbackModal` (Standard `true`), `soundEnabled`, `hapticsEnabled` und `totalRounds` (`10` bis `40`, Standard `19` fuer `2026-2045`).
  - `Navbar.tsx`: einzelner `Settings`-Icon-Button direkt neben dem bestehenden Ton-Button; Ton-Status zentral ueber `App.tsx` und `soundEngine.setMuted(muted)` synchronisiert (keine Layout-Aenderung am restlichen Spielfeld).
- **Einstellungsmenue & Runden-Popup (`web/src/components/SettingsModal.tsx`, `web/src/components/game/TurnFeedbackModal.tsx`, `web/src/types.ts`, `web/src/hooks/usePensionGame.ts`):**
  - `SettingsModal.tsx`: Apple-Dark-Mode-Dialog (`#161617`, Hairline-Borders, `Escape`/Backdrop-Schliessen) mit cleanem Slider fuer die Gesamt-Rundenzahl (`10` bis `40`, Live-Anzeige von Runden und Zieljahr, Neustart-Hinweis falls Zieljahr bereits ueberschritten), Schaltern fuer Runden-Popup, Soundeffekte und Haptik sowie **Standardwerte**-Reset.
  - `TurnFeedbackModal.tsx`: erscheint nach `handleSelectDilemmaOption` ausschliesslich waehrend `gameStatus === 'playing'` (keine Kollision mit `GameResultModal`), zeigt eine eigene **Reaktion der Bevoelkerung** fuer Jugend/Erwerbstaetige und Senioren/Rentner (Stimmungslabel, SVG-Fortschrittsbalken ohne Inline-Styles, Punkte-Delta und konkrete Ursache), darunter ein ausgerichtetes 2-Spalten-Raster mit vollstaendig lesbaren Kennzahlen in einheitlicher `de-DE`-Formatierung (`Pp.`, `Mrd. €`, `Mon.`, `Pkt.`, Tausenderpunkte), `marketNote`, Auswirkungshinweise und eine kontrollierte Checkbox zum kuenftigen Ausblenden.
  - `SettingsModal.tsx`: Slider-Track und -Thumb fuer Safari/`WKWebView`/Chrome vertikal exakt zentriert und Rand-Labels umbruchssicher formatiert.
- **Dynamische Rundenzahl, Score-Anzeige & Nach-2045-Stabilisierung (`web/src/simulation/gameBalanceEngine.ts`, `web/src/simulation/pensionEngine.ts`, `web/src/components/game/CampaignHud.tsx`, `TrajectoryChart.tsx`, `GameResultModal.tsx`, `WelcomeScreen.tsx`, `scoreHistory.ts`):**
  - `resolveTurn` / `evaluateGameStatus` werten `targetYear = 2026 + totalRounds` dynamisch aus; `CampaignHud`, `TrajectoryChart` (dynamische X-Achse & Ticks), `GameResultModal` und `WelcomeScreen` (inkl. optionaler Felder `totalRounds`/`targetYear` in `SavedRunScore`) zeigen Zieljahr und Rundenanzahl neben dem Score an.
  - `pensionEngine.ts` und `gameBalanceEngine.ts`: `2026-2045` bleibt unveraendert; ab `2046` stabilisiert sich der gesetzliche Nach-2039-Gleitpfad auf `47,1 %` (passend zum `retireeBaseline`-Erwartungswert), sodass auch 20- bis 40-Runden-Kampagnen ohne Dilemmata nach 2044 gewinnbar bleiben.
- **Build & Abschluss-Diagnose:**
  - `npm run build:sync` (`web/dist`: `index.html` 2,20 kB, CSS 60,91 kB, JS 806,94 kB) bitgleich nach `targets/macos/Resources/WebBundle` und `targets/ios/Resources/WebBundle` synchronisiert (`diff -qr` fehlerfrei).
  - Simulationslauf verifiziert: `10` Runden (`2036`, `victory`, Score `1209`), `19` Runden (`2045`, `victory`, Score `2608`), `40` Runden (`2066`, `victory`, Score `7900`).
  - Vollstaendige Diagnose (Rechte, `bash -n`, CRLF/LF, `diff -qr`, `tsc --noEmit --noUnusedLocals --noUnusedParameters`, XML/Plist/JSON/XIB/Scheme, Unicode-/Security-Scans, `compile_applet` & `lint_applet`) ohne Fehler bestanden.

### Nachbesserung aus erneuter Diagnose
- **Skriptrechte & Zeilenumbrueche:** `chmod 755` (`+x`) fuer `scripts/build-web-and-sync.sh`, `scripts/macos/build_macos_app.sh`, `scripts/macos/start_dev_mac.command` und `scripts/ios/start_simulator_ios.command` wiederhergestellt; `GenerationZukunft_Windows.bat` (`125` CRLF) und `scripts/windows/build_windows_exe.ps1` (`308` CRLF) auf `CRLF` zurueckgesetzt.
- **Dynamisches Zieljahr in Hinweistexten (`InteractiveTutorialDock.tsx`, `RulesMissionView.tsx`, `WelcomeScreen.tsx`, `GameChallengeScreen.tsx`, `App.tsx`):** Statische `2045`-Texte auf den eingestellten `targetYear`-Wert umgestellt.
- **Dezimalkomma in `marketNote` (`web/src/simulation/gameBalanceEngine.ts`):** Rendite-Ausgabe in beiden `marketNote`-Strings auf deutsches Komma (`9,8 %`) umgestellt.
- **WebBundle-Paritaet:** Production-Build per `npm run build:sync` nach `compile_applet`/`lint_applet` neu erzeugt, sodass `web/dist`, `targets/macos/Resources/WebBundle` und `targets/ios/Resources/WebBundle` wieder bitgleich sind.

### Windows-EXE Perfektionierung & Release-Vorbereitung (`v1.1.0`)
- **Windows-Host (`targets/windows/src/LauncherHost.cs`, strenges C# 5.0):**
  - `HttpListener` durch `TcpListener(IPAddress.Loopback, 0)` mit `ThreadPool` und `Semaphore(16)` ersetzt (keine `http.sys`-Admin-/ACL-Fehler auf Schul- und Behoerden-PCs, keine Port-Engpaesse).
  - HTTP-Parser mit Header-Limit (`65536` Bytes, `431`), Socket-Timeouts, `GET`/`HEAD`/`OPTIONS` (`405`), Traversal-Schutz (`400`), `X-Content-Type-Options: nosniff` und SPA-Fallback gehaertet.
  - Atomares Entpacken in versionierte `AppFiles_<hash>`-Ordner (Staging `AppFiles_tmp_*` + Best-Effort-Bereinigung alter Ordner) gegen Virenscanner-Dateisperren.
  - Chromium-/Edge-Handoff-Erkennung ueber Profil-`lockfile` verhindert vorzeitiges Beenden des lokalen Servers; Brave als dritter App-Browser ergaenzt; Fehlerprotokoll unter `%LOCALAPPDATA%\GenerationZukunft\startup.log`.
  - Headless-Modus `--self-test` (mit optionalem `--self-test-report`) prueft das eingebettete `WebBundle`, `GET`/`HEAD`/`POST`/`404`/Path-Traversal und SPA-Fallback direkt auf der kompilierten `.exe`.
- **Windows-Manifest, Builder & Batch-Starter (`targets/windows/resources/app.manifest`, `scripts/windows/build_windows_exe.ps1`, `GenerationZukunft_Windows.bat`):**
  - `app.manifest`: `PerMonitorV2`-DPI-Awareness und `longPathAware` ergaenzt.
  - `build_windows_exe.ps1` (`CRLF`): rekursives Kopieren von `assets/`, Vollstaendigkeitspruefung, UTF-8 ohne BOM fuer Manifest/`AssemblyInfo.cs`, `AssemblyInformationalVersion`, `/langversion:5`, `/utf8output`, PE-Header-Check (`MZ`), ehrliche Pruefung von `$sig.Status`, automatischer `--self-test`-Aufruf auf der finalen `.exe`, `README_WINDOWS.txt` im portablen ZIP, gehaertete Inno-Setup-Erkennung (inkl. Exit-Code-Check) sowie `SHA256SUMS.txt`.
  - `GenerationZukunft_Windows.bat` (`CRLF`): fehlendes Quoting um `--user-data-dir` fuer Benutzerordner mit Leerzeichen behoben und Chromium-App-Flags angeglichen.
- **Release-Automation & Versionierung (`v1.1.0`):**
  - `.github/workflows/main.yml`: Tag-Trigger (`v*`), Inno-Setup-Bereitstellung, Artefakt-Verifikation inkl. `SHA256SUMS.txt` sowie automatischer `release`-Job (`softprops/action-gh-release@v2`, `permissions: contents: write`) fuer Windows-`.exe`, portables ZIP, Setup-EXE und macOS-`.app.zip`.
  - Version einheitlich auf `1.1.0` (Build `2`) in `package.json`, `targets/macos/Configs/AppInfo.xcconfig` und `GenerationZukunft_iOS.xcodeproj/project.pbxproj` angehoben.
  - Release Notes unter `docs/RELEASE_NOTES_v1.1.0.md` angelegt und `README.md` auf den automatisierten Release-Prozess aktualisiert.
- **npm-`ERESOLVE`-Konflikt behoben (`package.json`):** `esbuild` von `^0.25.0` auf `^0.28.0` angehoben (passend zu `vite@8.4.6` und `tsx@4.23.16`), damit `npm install` unter Ubuntu und in GitHub Actions fehlerfrei durchlaeuft.

### Natives Android-Target & APK-Release-Integration (`targets/android/`)
- **Rueckwaertskompatibles Gradle/Kotlin-Projekt (`targets/android/`, ohne `web/src/`-Aenderungen):**
  - `settings.gradle.kts`, `build.gradle.kts` (AGP `8.6.1`, Kotlin `1.9.24`), `gradle.properties`, `app/build.gradle.kts` (`com.appligamer.rentenreformgamejag`, `minSdk = 23` / Android 6.0 bis `targetSdk = 35` / Android 15, `compileSdk = 35`, `versionCode = 2`, `versionName` automatisch aus `package.json`, `buildConfig = true`, optionales Release-Keystore-Signing mit installierbarem Debug-Fallback) und `app/proguard-rules.pro`.
  - `AndroidManifest.xml`: offline ohne `INTERNET`-Berechtigung, `enableOnBackInvokedCallback="true"`, `configChanges` fuer rotationsstabile Sitzungen und `allowBackup="true"`.
  - `MainActivity.kt` & `activity_main.xml`: Google `WebViewAssetLoader` (`https://appassets.androidplatform.net/assets/web/index.html`), `#000000`-Dark-Mode, `WindowInsetsCompat`-Edge-to-Edge/Display-Cutout-Padding (`Build.VERSION.SDK_INT`-geschuetzt), `OnBackPressedCallback`, `shouldOverrideUrlLoading`-Fallback fuer API 23, exaktes/Subdomain-Matching fuer Google-Fonts-Offline-Stubs, `#root`-Bereitschaftspruefung inkl. Play-Store-Update-Hinweis fuer aeltere System-WebViews sowie `onRenderProcessGone`-Recovery.
- **Icons fuer Android 6.0 bis 15 (`targets/android/app/src/main/res/`):**
  - Adaptive Icon (`mipmap-anydpi-v26/`) und Monochrome Icon (`ic_launcher_monochrome.xml`) aus dem bestehenden `ring.svg`-Vektor abgeleitet; zusaetzlich 10 anti-aliased Legacy-PNG-Mipmaps (`mipmap-mdpi` bis `xxxhdpi`, quadratisch & rund) fuer Android 6.0-7.1 erzeugt.
- **Sync, Build-Skript, CI/CD & Doku:**
  - `scripts/build-web-and-sync.sh` spiegelt `web/dist/` zusaetzlich bitgleich nach `targets/android/app/src/main/assets/web/` inkl. `diff -qr`.
  - `scripts/android/build_android_apk.sh` (`chmod 755`, `LF`) baut `dist/android/GenerationZukunft_Android.apk` samt `SHA256SUMS.txt`.
  - `.github/workflows/main.yml`: Node `22` im `web`-Job, neuer `android`-Job (`ubuntu-latest`, Java 17, Android SDK, Gradle `8.9`, optionales Keystore-Secret) und Aufnahme von `GenerationZukunft_Android.apk` in den automatischen `release`-Job.
  - `README.md` (Badges, Uebersichtstabelle, Stand `2026-12-28`, Android-Sektion) und `docs/RELEASE_NOTES_v1.1.0.md` aktualisiert.

---

## 2026-12-07

### Dynamische Apple-Farbsteuerung fuer macOS & iOS AppIcon (`AppIcon.icon`)
- **Gemeinsames Icon-Composer-Bundle (`targets/apple-shared/AppIcon.icon`):**
  - `targets/apple-shared/AppIcon.icon/icon.json` und vektorielle Vordergrund-Ebene `targets/apple-shared/AppIcon.icon/Assets/ring.svg` (ohne fest eingebrannte Squircle-Maske oder harte Schlagschatten) angelegt (`"supported-platforms": { "squares": "shared" }`, `"glass": true`, `"specular": true`, `"translucency"`, Obsidian-`fill` und `dark`-Spezialisierung).
  - Ermoeglicht Apple Liquid Glass / dynamische Icon-Darstellung unter macOS und iOS fuer **Standard**, **Dunkel**, **Transparent (Clear)** sowie **Eingefaerbt (Tinted, z. B. Rot oder beliebige Nutzerfarben)**.
- **Xcode-Integration & Bereinigung:**
  - `GenerationZukunft_macOS.xcodeproj/project.pbxproj` und `GenerationZukunft_iOS.xcodeproj/project.pbxproj` mit `AppIcon.icon` (`lastKnownFileType = folder.iconcomposer.icon`) im `Shared`-Group-Verbund und der `Resources`-Build-Phase verdrahtet.
  - `targets/macos/App/AppDelegate.swift`: Statische Laufzeit-Zuweisung `NSApp.applicationIconImage = icon` entfernt, damit macOS das dynamisch getoente/transparente Dock- und App-Switcher-Icon direkt ueber `CFBundleIconName = AppIcon` steuert.
  - Kollidierende Legacy-`AppIcon.appiconset`-Ordner aus `targets/macos/Resources/Assets.xcassets/` und `targets/ios/Resources/Assets.xcassets/` entfernt, damit `actool` in Xcode 26 konfliktfrei `AppIcon.icon` inkl. Rueckwaertskompatibilitaet kompiliert.
- **WebBundle-Sync & Verifikation:**
  - `scripts/build-web-and-sync.sh`, `npm run lint` (`tsc --noEmit`), Vite-Production-Build, `diff -qr` (`web/dist`, `targets/macos/Resources/WebBundle`, `targets/ios/Resources/WebBundle`), JSON-/SVG-/XML-/Plist-/XIB-/PBXProj-Checks sowie `bash -n` geprueft (`xcodebuild`/`actool` mangels macOS-Umgebung lokal nicht ausfuehrbar, fuer macOS-Build/CI vorbereitet).

---

## 2026-12-04

### Systematische Behebung aller Audit-Befunde (HOCH, MITTEL, NIEDRIG)
- **Launcher-Rechte, CI & Zeilenumbrüche:**
  - Ausführungsrechte (`chmod 755` / `0o755`) für `launchers/START_GAME_MAC.command`, `launchers/START_GAME_IOS.command`, `launchers/run_game_mac.sh` und `launchers/GenerationZukunft.app/Contents/MacOS/GenerationZukunft` wiederhergestellt; `START_GAME_IOS.command` im `chmod`-Aufruf von `run_game_mac.sh` ergänzt; `test -x`-Prüfung in `.github/workflows/main.yml` ergänzt.
  - `GenerationZukunft_Windows.bat` und `scripts/build_windows_portable.ps1` gemäß `.gitattributes` auf `CRLF` umgestellt.
- **Security-, Pfad- & Plattform-Härtung:**
  - `GenerationZukunft_Windows.bat` (PowerShell-Root-Grenze `$rootWithSep`), `scripts/build_windows_portable.ps1` (`ExtractEmbeddedBundle` & `ServeRequests` mit `Path.DirectorySeparatorChar` + `Uri.UnescapeDataString`, `-PfxSecurePassword` + `Dispose()`, `https://timestamp.digicert.com`) und `vite.config.ts` (`decodeURIComponent` mit `try/catch` und `artworksDir + path.sep`) gehärtet.
  - `platforms/ios/Runner/Info.plist` & `platforms/macos/Runner/Info.plist`: Überbreites `NSAllowsArbitraryLoadsInWebContent` entfernt (`NSAllowsLocalNetworking` + `NSExceptionDomains` für `127.0.0.1`/`localhost` beibehalten).
  - `platforms/shared/BundleSchemeHandler.swift`: `fallbackHTML` und `escapeHtml` um Quote-Escaping (`&quot;`, `&#39;`) ergänzt.
  - `platforms/windows/runner/flutter_window.cpp`: Null-Guard (`flutter_controller_ && flutter_controller_->engine()`) bei `WM_FONTCHANGE` ergänzt.
  - `GenerationZukunft_iOS.xcodeproj/project.pbxproj`: Ungenutzte `FLUTTER_BUILD_NAME`/`FLUTTER_BUILD_NUMBER`-Keys entfernt.
- **Web-Hygiene, A11y & Dokumentation:**
  - `index.html` & `metadata.json`: `maximum-scale=1.0` entfernt (WCAG 1.4.4 Pinch-to-Zoom) und Plattform-Beschreibungen auf Web, macOS, iOS/iPadOS und Windows vereinheitlicht.
  - `web/src/components/Navbar.tsx`: Entwickler-Schnellzugriff ehrlich als `type="text"` ohne irreführende Passwort-Maskierung ausgezeichnet.
  - `web/src/utils/clipboard.ts`: Gemeinsamen Clipboard-Helper mit sauberem `try/finally`-Fallback erstellt und in `ConsoleLogOverlayTab.tsx`, `DesignerAssetExplorer.tsx` und `PlatformExportHub.tsx` eingebunden.
  - `usePensionGame.ts` & `ConsoleLogOverlayTab.tsx`: Timeout-Refs bei Unmount bereinigt; `CitizenSimulation.tsx`: Division-by-Zero-Guard für `averageGrossSalary`; `App.tsx`: `useEffect`-Dependencies bereinigt; `#6e6e73` auf `#8e8e93` (WCAG AA) in `App.tsx`, `ConsoleLogOverlayTab.tsx`, `HandDrawnFrame.tsx` und `PlatformExportHub.tsx` angehoben.
  - Ungenutzte `export`-Keywords in `web/src/types.ts`, `InteractiveTutorialDock.tsx`, `dilemmasData.ts`, `gameBalanceEngine.ts` und `haptics.ts` entfernt.
  - `DesignerAssetExplorer.tsx`, `docs/graphic_designer_briefing.md`, `README.md` und `Protocoll.md`: Pfade (`docs/graphic_designer_briefing.md`, `platforms/...`), Standdatum (`2026-12-04`) und historische ASCII-Normalisierung bereinigt.
- **Flutter-Parität & Controller-Extraktion (`platforms/flutter/`):**
  - `pubspec.yaml` von ungenutzten Abhängigkeiten (`cupertino_icons`, `fl_chart`, `provider`, `intl`) bereinigt; `score_history.dart` um sequenzielle Schreibqueue für `scores.json` ergänzt.
  - Simulationszustand & Balance-Logik in `lib/simulation/game_board_controller.dart` ausgelagert, Schwellwerte/Marktboost an `web/src/simulation/gameBalanceEngine.ts` angeglichen, `mounted`-Guard in `game_board_screen.dart` ergänzt und starres `childAspectRatio: 0.90` durch flexibles Row-Layout ersetzt.
- **Nachbesserung aus Abschluss-Audit & WebBundle-Sync:**
  - `platforms/flutter/lib/simulation/game_board_controller.dart` & `platforms/flutter/lib/ui/screens/game_board_screen.dart`: Manuellen Slider-Zusatzkredit (`_manualExtraCredit`, `sliderExtraCredit` auf `[0.0, 30.0]` geclampt) sauber vom Karten-Bonus (`_cardExtraCredit`) getrennt, um `Slider`-Range-Assertions zu verhindern; vorzeitige Doppel-Addition von `card.deltaGenerationFundMrd` auf `_state.generationCapitalFund` in `playCard()` entfernt (Parität mit `web/src/simulation/gameBalanceEngine.ts`).
  - `web/src/App.tsx`: Ungenutzten Default-Import `React` entfernt (`tsc --noEmit --noUnusedLocals --noUnusedParameters` fehlerfrei).
  - Web-Production-Build (`npm run build`) ausgeführt und `web/dist/` bitgleich (`diff -qr` Exit `0`) nach `platforms/macos/Runner/WebBundle` und `platforms/ios/Runner/WebBundle` synchronisiert.
- **Saubere Ziel-Ordnerstruktur & 4 klare Ziel-Artefakte (`targets/` & `scripts/`):**
  - **Archivierung & Strukturabbau:** Historischen Flutter-/C++-Desktop-Prototyp sauber nach `archive/flutter_prototype/` (`flutter/`, `windows/`) verschoben; `platforms/` sowie veraltete Shell-Wrapper (`launchers/GenerationZukunft.app`, `launchers/run_game_mac.sh`) entfernt.
  - **Windows 1-Klick-Starter & PS1->EXE-Pipeline:** `GenerationZukunft_Windows.bat` im Hauptverzeichnis bereinigt; C#-Host (`targets/windows/src/LauncherHost.cs` mit HttpListener, ZipSlip-Prüfung und Edge/Chrome-`--app`-Start) sowie Manifest/Icon (`targets/windows/resources/`) aus dem PowerShell-Skript extrahiert und über `scripts/windows/build_windows_exe.ps1` nach `dist/windows/GenerationZukunft.exe` gebündelt (`CRLF` wiederhergestellt).
  - **Zwei saubere Xcode-Projekte & echte native macOS-App:** `GenerationZukunft_macOS.xcodeproj` (Target/Scheme `GenerationZukunft_macOS`, `GenerationZukunft.app`, ohne Flutter-Altlasten) auf `targets/macos/` (`App/AppDelegate.swift`, `App/MainWindowController.swift` mit `MainWindow`, `NSToolbar` sowie `Cmd+R`-Reload & `Cmd+E`-JSON-Verlaufsexport via `NSSavePanel`, `App/Base.lproj/MainMenu.xib`, bereinigte `.xcconfig` & `Entitlements`) und `targets/apple-shared/BundleSchemeHandler.swift` umgestellt; `GenerationZukunft_iOS.xcodeproj` auf `targets/ios/` und `targets/apple-shared/` verdrahtet.
  - **Build-/Sync-Skripte, CI/CD, Web-UI & Doku:** `scripts/build-web-and-sync.sh` (`npm run build:sync`), `scripts/macos/build_macos_app.sh` (Universal Binary nach `dist/macos/GenerationZukunft.app`), `scripts/macos/start_dev_mac.command` und `scripts/ios/start_simulator_ios.command` angelegt/aktualisiert; `.github/workflows/main.yml`, `.gitattributes`, `web/src/components/PlatformExportHub.tsx` und `README.md` synchronisiert sowie `web/dist/` bitgleich nach `targets/macos/Resources/WebBundle` und `targets/ios/Resources/WebBundle` gespiegelt.

---

## 2026-12-02

### Gezielte Bereinigung von KI-Mustern, Copywriting, A11y & Code-Qualität (ohne Redesign)
- **Visuelle Verfeinerung & Animationen (`web/src/index.css`, `GameChallengeScreen.tsx`, `InteractiveTutorialDock.tsx`, `PlatformExportHub.tsx`, `HandDrawnFrame.tsx`, `CitizenSimulation.tsx`, `WelcomeScreen.tsx`):**
  - Übertriebenen Amber-Outer-Glow am Tutorial-Spotlight durch präzisen Border-/Ring-Kontrast ersetzt; Verläufe auf Info-/Blueprint-Karten (`PlatformExportHub`, `HandDrawnFrame`) durch ruhige Obsidian-Flächen (`#161617`/`#121215`) vereinheitlicht und gemischte Kartenradien (`rounded-3xl` -> `rounded-2xl`) sowie `Bester Score`-Gewichtung abgestimmt.
  - Übergänge in Tutorial-Dock, Spotlight und Buttons auf `150-180 ms` (`ease-out`) gestrafft, Layout-Skalierungsjitter entfernt und globale `@media (prefers-reduced-motion: reduce)`-Regel in `index.css` ergänzt.
  - Emojis in der Projektstruktur-Übersicht (`PlatformExportHub.tsx`) entfernt und All-Caps-Zwischenüberschriften/`tabular-nums` in `CitizenSimulation.tsx` und `ConsoleLogOverlayTab.tsx` bereinigt.
- **Copywriting & Zeichenbereinigung (`WelcomeScreen.tsx`, `InteractiveTutorialDock.tsx`, `CampaignHud.tsx`, `DesignerAssetExplorer.tsx`, `dilemmasData.ts`):**
  - Floskeln ("direkt") sowie Gedankenstriche (`-`) im UI-Fließtext durch präzise, knappe Aussagen ersetzt; fehlende Übersetzung der Schwierigkeitsstufe in `GameResultModal.tsx` (`getDifficultyConfig(difficulty).label`) behoben.
- **UX-, Barrierefreiheits- & Code-Bereinigung (`Navbar.tsx`, `DilemmaPanel.tsx`, `ReformCardDeck.tsx`, `TrajectoryChart.tsx`, `DevSandboxDrawer.tsx`, `ToastBanner.tsx`, `ErrorBoundary.tsx`):**
  - Unbenutzte Imports (`User`, `ArrowRight`, `Palette`, `Download`, `Play`, `Sparkles`) entfernt, toten `<a href="#briefing">`-Copy-Link in `DesignerAssetExplorer.tsx` durch `<button type="button">` ersetzt, Empty States in `ReformCardDeck.tsx` und `DesignerAssetExplorer.tsx` ergänzt sowie echte Zwischenablage-Fehlerbehandlung und Timer-Cleanups eingebaut.
  - Durchgängige `type="button"`, `focus-visible`-Ringe, `aria-pressed`/`aria-expanded`/`role="dialog"`-Attribute, `Escape`/Backdrop-Schließen im Dev-Modal und `<label htmlFor>`-Verknüpfungen an allen Range-Slidern ergänzt.
- **Gezielte Unicode-, Zeichen- & Symbolbereinigung (Codebasis, Swift, Flutter, Launcher & Doku):**
  - **Mittelpunkte & Inline-Bullets (`|`, `-`):** UI-Trennzeichen in `App.tsx`, `WelcomeScreen.tsx`, `CampaignHud.tsx`, `CitizenSimulation.tsx`, `DesignerAssetExplorer.tsx`, `PlatformExportHub.tsx`, `RulesMissionView.tsx`, `InteractiveTutorialDock.tsx`, `DilemmaPanel.tsx`, `GameResultModal.tsx`, `TrajectoryChart.tsx`, `ConsoleLogOverlayTab.tsx`, `HandDrawnFrame.tsx` sowie Flutter-Screens (`welcome_screen.dart`, `game_board_screen.dart`) durch strukturelle Trennelemente (1px Hairline-Divider, `flex`-Abstände, semantische `<ul>`/`<li>`-Listen in `PlatformExportHub.tsx`, `|` bzw. `:`) ersetzt.
  - **Gedankenstriche, Ellipsen, Anführungszeichen, Dimensionen & ASCII-Bäume:** Geviert-/Halbgeviertstriche (`-`, `-`), Einzelzeichen-Ellipsen (`...` -> `...`), typografische Anführungszeichen (`"`/`"`), Pfeile (`->`) und Multiplikationszeichen (`x` -> `x` in Pixel-Angaben) in Web-UI, Simulation, `BundleSchemeHandler.swift`, `MainFlutterWindow.swift`, `GameViewController.swift`, `START_GAME_MAC.command`, `START_GAME_IOS.command`, `README.md`, `artworks/README.md` und `docs/graphic_designer_briefing.md` bereinigt sowie Kommentar-Trennleisten (`# ====`) und Box-Drawing-Zeichen im `<pre>`-Strukturbaum auf reines ASCII umgestellt.
- **Verifikation:** Regex-Komplettscan auf Unicode-/Symbol-Muster (`0` Restfunde), `npm run lint` (`tsc --noEmit`), Vite-Build (`web/dist/`), bitgleicher Abgleich (`diff -qr`) in `platforms/macos/Runner/WebBundle` und `platforms/ios/Runner/WebBundle`, XML-/Plist-/XIB-Validierung, `bash -n` und Dev-Server-Prüfung (`HTTP 200`) durchgeführt.

---

## 2026-12-01

### Minimalistisches App-Icon für macOS, iOS/iPadOS & Web (Obsidian + Amber-Orange-Ring)
- **`platforms/macos/Runner/Assets.xcassets/AppIcon.appiconset/` & `launchers/GenerationZukunft.app/Contents/Resources/AppIcon.icns`:** Auf Nutzerwunsch zum minimalistischen Kreis-Ring in der Sekundärfarbe Amber-Orange auf dunklem Apple-Dark-Mode-Obsidian-Tiefenverlauf zurückgeführt, ohne Säulen oder Liniengrafiken. Alle 10 macOS-Größen (`16x16` bis `512x512@2x` inkl. `icon_1024.png`) sowie `AppIcon.icns` (`ic07`-`ic10`) besitzen ein echtes Apple-HIG-Squircle (`824x824` auf `1024x1024` transparentem RGBA-Canvas) mit feinem Specular-Rim und Dock-Schatten.
- **`platforms/ios/Runner/Assets.xcassets/AppIcon.appiconset/icon_1024.png`:** Vollflächiges, opakes `1024x1024`-RGB-PNG (`PNG24`, ohne Alphakanal) mit identischem Obsidian-Verlauf und zentriertem Amber-Orange-Ring für volle Xcode-/iOS-Kompatibilität.
- **`index.html`:** Inline-SVG-Favicon synchron auf das minimalistische Obsidian- & Amber-Orange-Ring-Motiv umgestellt.
- **Verifikation:** `npm run lint` (`tsc --noEmit`), Vite-Build (`web/dist/`), bitgleicher `WebBundle`-Abgleich (`diff -qr`) nach `platforms/macos/Runner/WebBundle` und `platforms/ios/Runner/WebBundle`, Asset-/`Contents.json`-/`Info.plist`-/XIB-Validierung sowie HTTP-200-Prüfung auf Port 3000 durchgeführt.

---

## 2026-11-30

### macOS Boot-Blackscreen-Prävention, `econo=me`-Dock-Name & AppIcon (`GenerationZukunft_macOS.xcodeproj`)
- **`platforms/macos/Runner/MainFlutterWindow.swift`:**
  - `MainFlutterWindow.awakeFromNib()` ruft nun zuerst `super.awakeFromNib()` auf und weist `MacGameViewController` sauber zu.
  - `MacGameViewController` nutzt einen echten Backing-`NSView`-Container mit AutoLayout-Constraints statt `self.view = webView` direkt.
  - Die Erstellung und das Laden von `WKWebView` wurden aus `awakeFromNib()`/`viewDidLoad()` auf **`viewDidAppear()` + `DispatchQueue.main.async`** (mit `startBootIfNeeded()`-Absicherung in `AppDelegate`) verlagert, sodass die WebView erst nach dem `makeKeyAndOrderFront` auf einer aktiven Fensterfläche initialisiert wird; `LocalBundleHTTPServer.restartIfNeeded()` startet nicht-blockierend auf `DispatchQueue.global(qos: .userInitiated)`.
  - Natives AppKit-Lade-/Status- und Retry-Overlay in einer sichtbaren `#161617`-Bento-Card (`NSProgressIndicator`, Status-Label, "Erneut laden"-Button) verhindert stumme schwarze Fenster beim Boot oder bei Fehlern; frühe `0,35 s`-Post-`didFinish`-Mount-Prüfung (`reportFailureIfEmpty: false` gegen vorzeitiges Abbrechen langsamer Starts), Alpha-Guard in `hideNativeOverlay()`, `NSLog`-Startdiagnose, Watchdog (`2,5 s`/`3,5 s`) und Terminations-Limit (`webContentTerminationCount`) verhindern Endlos-Reload-Schleifen und schalten bei Bedarf (z. B. `NSURLErrorDomain -1004`) sofort auf `loadInlinedFallback` um.
- **`platforms/shared/BundleSchemeHandler.swift` & `platforms/ios/Runner/GameViewController.swift`:** `buildInlinedAppHTML(webRoot:)` entfernt gebündelte `<script src="./assets/...">`-Tags aus `<head>` und bettet selbstständige Produktions-Bundles als klassisches `<script>` (ohne `type="module"`/`crossorigin`, sofern keine Top-Level-ES-Imports/Exports genutzt werden) direkt vor `</body>` ein, sodass `#root` bereits im DOM existiert und `WKWebView` unter `app://` keine ES-Modul-/CORS-Blockade auslöst; `0,35 s`-Mount-Guard und Overlay-Alpha-Guard analog in `GameViewController.swift` ergänzt.
- **`econo=me`-App-Name & macOS Dock-Icon:**
  - `platforms/macos/Runner/Assets.xcassets/AppIcon.appiconset/` & `platforms/ios/Runner/Assets.xcassets/AppIcon.appiconset/`: Einheitliches App-Icon passend zum Apple-Dark-Mode-Design neu gestaltet (Obsidian-Tiefenverlauf mit Amber-/Sky-Glow, zweigeteilter Vitalwert-Ring und 3-Säulen-/Wachstums-Emblem). Für macOS als echtes HIG-Squircle (`824x824` auf transparentem `1024x1024`-RGBA-Canvas inkl. Specular-Rim & Dock-Schatten) in allen 10 Größen (`16x16` bis `512x512@2x`), für iOS/iPadOS als vollflächiges opakes `1024x1024`-RGB-PNG ohne Alphakanal, für `launchers/GenerationZukunft.app/Contents/Resources/AppIcon.icns` (mit `CFBundleIconFile = AppIcon` in `Info.plist`) sowie als synchrones Inline-SVG-Favicon in `index.html`.
  - `GenerationZukunft_macOS.xcodeproj`, `Runner.xcscheme`, `AppInfo.xcconfig`, `Info.plist`, `MainMenu.xib` & `launchers/`: Produkt-/Bundle- und Dock-Name auf **`econo=me`** (`econo=me.app`, `CFBundleName = econo=me`, `CFBundleDisplayName = econo=me`) umgestellt bei explizit beibehaltenem Swift-Modulnamen `PRODUCT_MODULE_NAME = Runner` für die XIB-Auflösung.
- **`platforms/macos/Runner/AppDelegate.swift`:** Aktivierung der App, `makeKeyAndOrderFront`, Fallback-Trigger für `startBootIfNeeded()` sowie `applicationShouldHandleReopen` für erneutes Öffnen über das Dock ergänzt.
- **`platforms/macos/Runner/Info.plist`, `DebugProfile.entitlements` & `Release.entitlements`:** `NSAppTransportSecurity` um `NSAllowsArbitraryLoadsInWebContent` sowie explizite `NSExceptionDomains` (`127.0.0.1`, `localhost`) und `NSLocalNetworkUsageDescription` erweitert; `com.apple.security.cs.allow-jit` und `com.apple.security.cs.allow-unsigned-executable-memory` für Debug und Release (Standard-Konfiguration) ergänzt.
- **`GenerationZukunft_macOS.xcodeproj/project.pbxproj`:** `WebKit.framework` explizit in die `Frameworks`-Build-Phase des Targets `Runner` verlinkt (`MainMenu.xib` mit `toolsVersion="25408"` beibehalten).
- **Alle ausführbaren Starter im Haupt- & `launchers/`-Verzeichnis geprüft & gehärtet:**
  - `GenerationZukunft_Windows.bat`: PowerShell-HttpListener um `try/catch`, URL-Decoding, Path-Traversal-Prüfung, `Cache-Control: no-cache`, zusätzlichen `.exe`-Suchpfad (`dist_windows\GenerationZukunft_Windows\GenerationZukunft.exe`), automatisches `npm install` im `:try_dev`-Fallback sowie reine Windows-`CRLF`-Zeilenenden erweitert.
  - `launchers/START_GAME_MAC.command`, `launchers/START_GAME_IOS.command`, `launchers/run_game_mac.sh` & `launchers/GenerationZukunft.app/Contents/MacOS/GenerationZukunft`: Ausführungsrechte (`chmod 755` / `0o755`) und reine Unix-`LF`-Zeilenenden wiederhergestellt und Pfadauflösung (`ROOT_DIR`) geprüft.
- **Web-/Preview-Laufzeithärtung (`Script error.`-Prävention):**
  - `index.html` & `web/src/main.tsx`: Fehlenden `./favicon.ico`-Link (404) und das Inline-`onload`-Attribut am Google-Fonts-Stylesheet entfernt; Fonts werden stattdessen nach dem Mount non-blocking mit `crossOrigin = "anonymous"` und stillem Offline-Fallback nachgeladen.
  - `web/src/utils/consoleLogger.ts` & `web/src/components/GameChallengeScreen.tsx`: Opake externe `Script error.`-Ereignisse (ohne Datei/Zeile/Stack) werden sauber als `warn` eingestuft; `scrollTo`/`scrollIntoView` mit Fallback abgesichert.
- **Verifikation:** `npm run lint` (`tsc --noEmit`), Vite-Build (`web/dist/`), bitgleicher Abgleich (`diff -qr`) nach `platforms/macos/Runner/WebBundle` und `platforms/ios/Runner/WebBundle`, Mehrfachtest des HTTP-Bundles (3 Durchläufe) + Vite-Preview-Test, PowerShell-Extraktionscheck, Swift-Syntax-/Klammerprüfung, XML-/Plist-/XIB-/JSON-/Entitlements-Checks sowie `bash -n` geprüft.

---

## 2026-11-29

### UI/UX-Erweiterung: Interaktives Live-Tutorial auf der echten Spielseite
- **`web/src/components/game/InteractiveTutorialDock.tsx`:** Neues animiertes Tutorial-Dock (`motion/react`, `AnimatePresence`, `MotionConfig reducedMotion="user"`) mit 5 geführten Schritten direkt auf der vollständigen Spielseite (`Steuerzentrale`, `Die 4 Vitalwert-Ringe`, `Jahres-Dilemma`, `Reformkarten`, `Langzeit-Prognose`), klickbaren Fortschritts-Segmenten und Tastatursteuerung (`<-` / `->` / `Esc`).
- **`web/src/components/GameChallengeScreen.tsx`:** Alle Spielbereiche (`CampaignHud`, die 4 `AppleRadialGauge`-Ringe, `DilemmaPanel`, `ReformCardDeck`, `TrajectoryChart`) werden als reale Gesamtseite dargestellt, fokussierte Bereiche per Spotlight-Rahmen animiert hervorgehoben und automatisch zentriert gescrollt (`scrollIntoView`), während inaktive Bereiche sanft abdimmen. Beim Start in Runde 1 blenden Spotlight-Rahmen und Tutorial-Dock direkt aus (`opacity`/`transform`) und geben das Spielfeld ohne Seitenwechsel sofort für Jahr 2026 frei.
- **`web/src/components/WelcomeScreen.tsx` & `web/src/App.tsx`:** Alte statische Text-Tutorialseite entfernt; "Live-Tutorial starten" wechselt direkt auf das echte Spielfeld mit aktiviertem `tutorialActive`-Modus (`onFinishTutorial` -> direkter Übergang in Runde 1).
- **Verifikation:** `npm run lint` (`tsc --noEmit`), Vite-Production-Build (`web/dist/`) sowie bitgleicher Abgleich (`diff -qr`) in `platforms/ios/Runner/WebBundle` und `platforms/macos/Runner/WebBundle` geprüft.

---

## 2026-11-27

### GitHub-Commits (Chronologisch)
- **`6475376`** *(refactor(macos): add iOS support to Xcode project)* - `MainFlutterWindow` in `MacGameViewController` refaktoriert und das iOS-Target/Scheme **`Runner-iOS`** direkt in `macos/Runner.xcodeproj` integriert (`Runner-iOS.xcscheme`, `START_GAME_IOS.command`, `.github/workflows/main.yml`).
- **`8800d93`** *(refactor(ios/macos): rewrite local HTTP server and update app branding)* - `NWListener` in `macos/Shared/BundleSchemeHandler.swift` und `ios/Runner/BundleSchemeHandler.swift` durch einen synchron bindenden POSIX-BSD-Socket-Loopback-Server (`LocalBundleHTTPServer` auf `127.0.0.1`) ersetzt, um `WKWebView`-CORS- und ES-Modul-Probleme (schwarzer Bildschirm) endgültig zu beseitigen; `WKUIDelegate` ergänzt; macOS-Menüs/Info.plist auf "Generation Zukunft" umgestellt; WebBundle-Assets aktualisiert.
- **`0e52c5b`** *(Update project.pbxproj)* - Xcode-Projektdatei `macos/Runner.xcodeproj/project.pbxproj` auf `objectVersion = 56` aktualisiert und das Signatur-Team `DEVELOPMENT_TEAM = Y4K9X2HCX2` für `Runner` und `Runner-iOS` (Debug & Release) eingetragen.

### Weitere lokale Optimierungen & Bugfixes (Workspace)
- **WebBundle- & Xcode-Härtung:**
  - `macos/Shared/BundleSchemeHandler.swift` & `ios/Runner/BundleSchemeHandler.swift`: Pfadabgrenzung im Loopback-Server und Scheme-Handler auf exakten `rootPath`- bzw. `rootPath + "/"`-Abgleich verschärft.
  - `macos/Runner/MainFlutterWindow.swift` & `ios/Runner/GameViewController.swift`: `WKUIDelegate`-Handling, `autoresizingMask`, `minSize = 960x640` (macOS) und robustere `2,5s`-`#root`-Readiness-Prüfung mit sauberem `components(separatedBy: "::")` ergänzt.
  - `macos/Runner/Info.plist`: `CFBundleDisplayName` auf `Generation Zukunft` gesetzt.
  - `START_GAME_IOS.command`: Automatische Erkennung bereits gebooteter sowie beliebiger iPhone-Simulatoren plus `simctl bootstatus -b` vor App-Installation und Start ergänzt.
  - `.github/workflows/main.yml`: WebBundle-Synchronisation für sowohl `macos/Runner/WebBundle` als auch `ios/Runner/WebBundle` im CI-Workflow hinterlegt.
- **Gezielte Laufzeit-Stabilisierung in `src/` (ohne Änderung an Spielmechanik oder UI-Design):**
  - `src/utils/scoreHistory.ts`: Lesen und Schreiben von `window.localStorage` vollständig in `try/catch` gekapselt, damit ein `SecurityError` in restriktiven Safari-/WKWebView-Kontexten den App-Start nicht mehr blockiert.
  - `src/utils/consoleLogger.ts`: Re-entrancy-Schutz (`isNotifying`) und `typeof ErrorEvent`-Guard ergänzt, um Endlos-Rekursionen bei `console.error` während eines React-Renders auszuschließen.
  - `src/components/PlatformExportHub.tsx` & `src/components/DesignerAssetExplorer.tsx`: `navigator.clipboard.writeText` mit `try/catch` und `execCommand('copy')`-Fallback abgesichert.
  - `src/utils/soundEffects.ts`: `AudioContext`-Erzeugung gekapselt und automatisches `resume()` bei Status `suspended` ergänzt.
- **Radikale Hauptordner-Bereinigung & strikte Xcode-Trennung (macOS vs. iOS/iPadOS):**
  - **Hauptordner auf Plattform-Starter reduziert:** Direkt sichtbar im Root liegen `GenerationZukunft_Windows.bat`, `GenerationZukunft_iOS.xcodeproj` und `GenerationZukunft_macOS.xcodeproj` (zusammen mit den technisch für Vite/Node/AI Studio & Git erforderlichen Root-Konfigurationen `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `metadata.json`, `.gitignore`, `.gitattributes`, `.env.example`).
  - **Klar beschriftete Unterordner:** `web/` (`web/src/`, `web/dist/`), `platforms/macos/`, `platforms/ios/`, `platforms/shared/`, `platforms/windows/`, `platforms/flutter/`, `launchers/` (`START_GAME_MAC.command`, `START_GAME_IOS.command`, `run_game_mac.sh`, `GenerationZukunft.app`), `scripts/`, `artworks/` und `docs/` (`README.md`, `LICENSE.md`, `graphic_designer_briefing.md`, `Protocoll.md`).
  - **`GenerationZukunft_macOS.xcodeproj` strikt macOS-only:** Kombiniertes `Runner-iOS`-Target entfernt, `SDKROOT = macosx`, `SUPPORTED_PLATFORMS = macosx`, `MACOSX_DEPLOYMENT_TARGET = 12.0`, `DEVELOPMENT_TEAM = Y4K9X2HCX2`, `objectVersion = 56`; `platforms/macos/Runner/Assets.xcassets/AppIcon.appiconset/Contents.json` vom fehlerhaften `"platform": "ios"`-Eintrag bereinigt.
  - **`GenerationZukunft_iOS.xcodeproj` strikt iOS & iPadOS:** Eigenständiges Projekt mit Target/Scheme `GenerationZukunft_iOS`, `SDKROOT = iphoneos`, `SUPPORTED_PLATFORMS = "iphoneos iphonesimulator"`, `TARGETED_DEVICE_FAMILY = "1,2"` (iPhone & iPad), `IPHONEOS_DEPLOYMENT_TARGET = 15.0`, `DEVELOPMENT_TEAM = Y4K9X2HCX2`, `objectVersion = 56`.
  - **Windows & CI/CD (`.github/workflows/main.yml`):** `scripts/build_windows_portable.ps1` und `GenerationZukunft_Windows.bat` auf die neuen Pfade (`platforms/flutter`, `platforms/windows`, `web/dist`) umgestellt; CI um den Job `windows` (`runs-on: windows-latest`) zur automatischen Erzeugung von `GenerationZukunft.exe` erweitert.
  - **Haptisches Feedback (Web `Navigator.vibrate` + Native Swift `HapticBridge`):**
    - `web/src/utils/haptics.ts`: Neue `HapticFeedbackEngine` mit kalibrierten Mustern für `Navigator.vibrate()` (`selection`, `light`, `medium`, `heavy`, `success`, `warning`, `error`) sowie automatischer Bridge-Weiterleitung an `window.webkit.messageHandlers.haptics`.
    - Eingebunden in `usePensionGame.ts` (Dilemma-Optionen, Reformkarten, Schwierigkeitsgrad, Neustart, Warnung, Sieg/Game-Over), `ReformCardDeck.tsx` (Filter-Tabs), `Navbar.tsx` (Navigation, Sound-Toggle, Entwickler-Modal), `WelcomeScreen.tsx` (Start, Tutorial-Schritte, Verlauf) und `CitizenSimulation.tsx` (gedrosselte Slider-Haptik).
    - `platforms/shared/BundleSchemeHandler.swift`, `platforms/ios/Runner/GameViewController.swift`, `platforms/macos/Runner/MainFlutterWindow.swift`: Native Swift-Klasse `HapticBridge: WKScriptMessageHandler` ergänzt (`UIImpactFeedbackGenerator`, `UISelectionFeedbackGenerator`, `UINotificationFeedbackGenerator` unter iOS/iPadOS bzw. `NSHapticFeedbackManager.defaultPerformer` unter macOS) inkl. sauberem `deinit`-Cleanup.
  - **iPhone-11-Echtgerät-Fix (Behebung des schwarzen Bildschirms nach Installation auf physischem iPhone):**
    - `index.html`: Externes Google-Fonts-Stylesheet auf nicht-blockierendes Laden (`media="print" onload="this.media='all'"`) umgestellt, damit `WKWebView` auch offline oder bei langsamer Mobilfunkverbindung sofort rendert.
    - `vite.config.ts`: `build.target` auf `['es2020', 'safari15']` (passend zu `IPHONEOS_DEPLOYMENT_TARGET = 15.0`) gesetzt und `web/dist/` neu in beide `WebBundle`-Ordner synchronisiert.
    - `platforms/ios/Runner/Info.plist`: `NSAppTransportSecurity` um `NSAllowsArbitraryLoadsInWebContent`, `NSAllowsLocalNetworking` sowie explizite `NSExceptionDomains` (`127.0.0.1`, `localhost`) erweitert.
    - `platforms/ios/Runner/SceneDelegate.swift`: `@objc(SceneDelegate)` für zuverlässige Runtime-Auflösung des `UIApplicationSceneManifest` auf iOS-Geräten ergänzt.
    - `platforms/shared/BundleSchemeHandler.swift`: `LocalBundleHTTPServer` gehärtet (`SIGPIPE` ignoriert, `SO_NOSIGPIPE`, `TCP_NODELAY`, `SO_RCVTIMEO`/`SO_SNDTIMEO`, `EINTR`/`EAGAIN`-Schleifen in `recv`/`sendAll`, `shutdown(SHUT_WR)` vor `close`, stabiler Portbereich `41735-41750` für persistentes `localStorage`, Health-Check & Auto-Restart); `buildInlinedAppHTML(webRoot:)` für autarke Offline-Wiederherstellung ohne Loopback-Socket sowie HTML-Escaping im `errorGuardJS` ergänzt.
    - `platforms/ios/Runner/GameViewController.swift` & `platforms/macos/Runner/MainFlutterWindow.swift`: Unabhängiger `DispatchWorkItem`-Readiness-Watchdog, automatischer Inline-Fallback (`loadInlinedFallback`), `UIApplication.willEnterForegroundNotification`-Server-Wiederherstellung und `webViewWebContentProcessDidTerminate`-Auto-Reload integriert.
    - **Watchdog-/SIGKILL-Entkopplung (`GameViewController.swift`, `Info.plist`, `GenerationZukunft_iOS.xcodeproj`):** `WKWebView`-Initialisierung und Start von `LocalBundleHTTPServer` aus `viewDidLoad()`/`scene(_:willConnectTo:)` herausgenommen (`viewDidAppear` + Hintergrund-GCD-Queue), um Launch-Watchdog-Abbrüche (`0x8badf00d` / `SIGKILL`) auszuschließen; natives Lade-Overlay mit Retry-Button (`setupNativeOverlayUI`) gegen leere schwarze Bildschirme ergänzt; `didEnterBackgroundNotification`-Server-Stopp und Terminations-Zähler (`webContentTerminationCount`) gegen Endlos-Reloads eingebaut; `Info.plist` auf `$(MARKETING_VERSION)`/`$(CURRENT_PROJECT_VERSION)` umgestellt und `WebKit.framework` explizit gelinkt.
  - **Root-Wiederherstellung für GitHub-Reiter (`LICENSE.md`, `README.md`, `Protocoll.md`):**
    - `LICENSE.md` (PolyForm Noncommercial License 1.0.0), `README.md` und `Protocoll.md` aus `docs/` zurück ins Hauptverzeichnis (`/`) verschoben, damit GitHub den **PolyForm Noncommercial 1.0.0**-Lizenz-Reiter und `README.md` wieder direkt erkennt und `Protocoll.md` im Wurzelverzeichnis sichtbar ist.
    - `README.md` um sauber getrennte, einheitlich gestaltete Navigations-Buttons in 3 Gruppen (`Protocoll.md` & `LICENSE.md`, Plattformen, Design & CI/CD), eine Übersichtstabelle der wichtigsten Repository-Infos sowie die direkt geöffnete `<details open>`-Protokoll-Übersicht erweitert.
- **Verifikation & Dokumentation:**
  - `npm run lint` (`tsc --noEmit`), Vite-Production-Build (`web/dist/` mit `safari15`-Target), bitgleicher Abgleich (`diff -qr`) in `platforms/macos/Runner/WebBundle` & `platforms/ios/Runner/WebBundle`, `bash -n`, XML-/Plist-/XIB-Validität, Swift-Klammerprüfung und alle Dateireferenzen beider `.xcodeproj`-Projekte erfolgreich geprüft.
  - `Protocoll.md` im Hauptverzeichnis unter dem bestehenden Tagesabschnitt `2026-11-27` fortgeführt.

---

## 2026-11-26

### GitHub-Commits (Chronologisch)
- **`ca5f6e6`** *(build: update web production assets)* - Produktions-Web-Assets neu gebaut und im Repository aktualisiert.
- **`9ad8d75`** *(chore(macos): improve launcher scripts and MIME support)* - macOS-Launcher-Skripte verbessert und MIME-Typ-Unterstützung für ausgelieferte Web-Assets erweitert.
- **`15c5472`** *(fix(macos): ensure launcher script persists in foreground)* - `START_GAME_MAC.command` so umgebaut, dass der Server-Prozess aktiv im Vordergrund bleibt (kein sofortiges `[Prozess beendet]` mehr) und `npm install` automatisch bei fehlendem `vite` greift.
- **`9ec6798`** *(chore: ignore Xcode workspace files)* - `.gitignore` erweitert, um flüchtige Xcode-Workspace- und User-Dateien (`xcuserdata/`, `project.xcworkspace/`) auszuschließen.
- **`9a81b36`** *(ci: add GitHub Actions workflow for web and macOS)* - `.github/workflows/main.yml` für automatisches Linting, Web-Build und macOS-Xcode-Builds inklusive Artefakt-Upload eingerichtet.
- **`761c136`** *(chore(build): update macOS launch scripts and project settings)* - Verzeichnisstruktur bereinigt/abgeflacht (Flutter/Assets/Root-Starter vereinheitlicht), Startskripte (`START_GAME_MAC.command`, `GenerationZukunft.app`) und Xcode-Projektkonfigurationen überarbeitet.
- **`efea65b`** *(feat: implement local HTTP server for WKWebView)* - Lokalen Loopback-HTTP-Server in `BundleSchemeHandler.swift` für macOS und iOS eingeführt, um ES-Module, CSS und `localStorage` in `WKWebView` nativ zu laden; macOS-Entitlements (`Release.entitlements`), Window-Management und Plattform-Starter (`START_GAME_MAC.command`, `START_GAME_IOS.command`, `START_GAME_WINDOWS.bat`, `build_windows_portable.ps1`) angepasst.

---

## 2026-11-25

### GitHub-Commits (Chronologisch)
- **`393e83b`** *(docs: simplify graphic designer briefing)* - `graphic_designer_briefing.md` verschlankt und für Grafik-Zulieferungen klarer strukturiert.
- **`5e2bc05`** *(fix 3,8)* - Anpassungen in `macos/Runner.xcodeproj/project.pbxproj` und `macos/Runner/Base.lproj/MainMenu.xib` für  die macOS-Xcode-Kompatibilität.
- **`09b46ae`** *(Update license from MIT to PolyForm Noncommercial 1.0.0)* - Lizenzwechsel von MIT auf **PolyForm Noncommercial 1.0.0**.
- **`6e59e31`** *(Add LICENSE.md file)* - Lizenzdatei `LICENSE.md` hinzugefügt.
- **`f990fcf`** *(Update LICENSE.md with new copyright notice)* - Copyright-Hinweis in `LICENSE.md` aktualisiert.
- **`91faa82`** *(Update README with license and section heading changes)* - `README.md` an die neue Lizenz und aktualisierte Abschnittsüberschriften angepasst.
- **`8edc93a`** *(Change commercial use contact email in README)* - Kontaktadresse für kommerzielle Anfragen in `README.md` aktualisiert.

---

## 2026-11-24

### GitHub-Commits (Chronologisch)
- **`8786e52`** *(feat: add early log capture for webview2)* - Frühe Log-Erfassung (`__EARLY_LOGS__`) für die WebView-Diagnose integriert.
- **`ff5095b`** *(bh)* - Aktualisierung von Xcode-Metadaten (`UserInterfaceState.xcuserstate` und `Runner-iOS.xcscheme`).
- **`9f0c4eb`** *(unnötiger ballast)* - Nicht benötigte Screenshot-/Testdateien aus `WebBundle/assets/aistudio/` entfernt.
- **`b36104a`** *(Remove synchronization note from README)* - Synchronisationshinweis aus `README.md` entfernt.
- **`7dc5113`** *(refactor(windows): improve build automation and stability)* - Windows-Build-Skript und Desktop-Stabilität verbessert.
- **`d7d6ba2`** *(refactor: simplify project and update assets)* - Projektstruktur vereinfacht und WebBundle-/Asset-Dateien aktualisiert.
- **`f1a5073`** *(Update UserInterfaceState.xcuserstate)* - Xcode-Benutzeroberflächenstatus aktualisiert.
- **`cece7a8`** *(Merge branch 'main' of https://github.com/Appligamer/rentenreform_game_JAG)* - Branch-Zusammenführung auf `main`.
- **`0fc8008`** *(fix: update font loading and assets)* - Schriftarten-Laden und Asset-Referenzen korrigiert.
- **`b98ad74`** *(Create UserInterfaceState.xcuserstate)* - Xcode-Workspace-Zustandsdatei angelegt.
- **`7eb57e4`** *(chore: update gitignore and remove IDE user data)* - `.gitignore` gepflegt und IDE-Benutzerdaten entfernt.
- **`eed16f6`** *(docs(windows): simplify portable build process)* - Dokumentation für den portablen Windows-Build vereinfacht.
- **`ba35869`** *(chore: add favicon support and update build docs)* - Favicon-Unterstützung (`index.html`) und Build-Dokumentation ergänzt.
- **`1d13bb9`** *(chore: add MIT license and improve build script)* - Lizenzdatei ergänzt und Build-Skript weiter verbessert.

---

## 2026-11-20

### GitHub-Commits (Chronologisch)
- **`6425e30`** *(feat: update simulation logic and card architecture)* - Simulationslogik (Rentenmathematik, Balance-Engine, Schwierigkeitsgrade) und Reformkarten-Architektur erweitert.
- **`a473726`** *(Create launch.json)* - VS-Code-Startkonfiguration (`.vscode/launch.json`) erstellt.
- **`b06fcf2`** *(feat(ios): initialize native iOS runner project)* - Natives iOS-Runner-Projekt (`ios/Runner.xcodeproj`, `GameViewController.swift`, `BundleSchemeHandler.swift`) initialisiert.
- **`bf79056`** *(fix)* - Xcode-Workspace- und Scheme-Dateien für macOS korrigiert (`Runner.xcscheme`).
- **`e1f6064`** *(build: update documentation and Windows configuration)* - Projektdokumentation und Windows-Konfiguration aktualisiert.
- **`66f35c0`** *(Update UserInterfaceState.xcuserstate)* - Xcode-UI-Status aktualisiert.
- **`845db69`** *(Update UserInterfaceState.xcuserstate)* - Xcode-UI-Status aktualisiert.
- **`c984077`** *(feat(ios): implement SceneDelegate and add CORS support)* - `SceneDelegate.swift` für iOS-Lifecycle ergänzt und CORS-Header im Bundle-Handler implementiert.
- **`6796c81`** *(Update UserInterfaceState.xcuserstate)* - Xcode-UI-Status aktualisiert.

---

## 2026-10-21

### GitHub-Commits (Chronologisch)
- **`027e187`** *(feat: implement core game loop and UI styling)* - Kern-Spielschleife, Jahresdilemmata, Bürger-Lebenslauf und Apple-Dark-Mode-UI (`#000000` / `#161617`) umgesetzt.
- **`29a14c5`** *(fix(macos): correct typo in MainMenu.xib)* - Tippfehler in `MainMenu.xib` behoben.
- **`2beb734`** *(chore(macos): initialize main menu configuration)* - macOS-Hauptmenü (`MainMenu.xib`) initialisiert.
- **`6c69ef0`** *(chore(macos): update MainMenu XIB configuration)* - macOS-`MainMenu.xib`-Konfiguration aktualisiert.

---

## 2026-10-20

### GitHub-Commits (Chronologisch)
- **`8c906e8`** *(Initial commit)* - Erstes Initial-Commit des Repositories `rentenreform_game_JAG`.
- **`86da6d3`** *(feat: initialize project structure for pension simulation)* - Grundstruktur des plattformübergreifenden Rentensimulations-Projekts (`pension_game_simulation`) mit Web-/TypeScript- und Flutter-/Desktop-Basis aufgebaut.
