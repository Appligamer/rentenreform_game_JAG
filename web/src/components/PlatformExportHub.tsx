import React, { useEffect, useRef, useState } from 'react';
import { Apple, Monitor, Terminal, Copy, Check, FolderGit2 } from 'lucide-react';
import { copyTextToClipboard } from '../utils/clipboard';

export const PlatformExportHub: React.FC = () => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copyFailedKey, setCopyFailedKey] = useState<string | null>(null);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const copyCommand = async (cmd: string, key: string) => {
    setCopyFailedKey(null);
    const ok = await copyTextToClipboard(cmd);

    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }

    if (ok) {
      setCopiedKey(key);
      resetTimerRef.current = window.setTimeout(() => setCopiedKey(null), 2500);
    } else {
      setCopiedKey(null);
      setCopyFailedKey(key);
      resetTimerRef.current = window.setTimeout(() => setCopyFailedKey(null), 3000);
    }
  };

  const macCommand = `./scripts/macos/start_dev_mac.command`;
  const winCommand = `powershell -ExecutionPolicy Bypass -File scripts\\windows\\build_windows_exe.ps1`;
  const fullGitSyncCmd = `cd ~ && rm -rf rentenreform_game_JAG && git clone https://github.com/Appligamer/rentenreform_game_JAG.git rentenreform_game_JAG && cd rentenreform_game_JAG && (open GenerationZukunft_macOS.xcodeproj 2>/dev/null || open .)`;

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2 text-xs text-[#86868b] mb-1 font-mono">
          <span>Multiplattform-Architektur</span>
          <span aria-hidden="true" className="h-3 w-px bg-white/15" />
          <span>Plattform-Starter</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white text-balance">
          Direktstart für Apple macOS &amp; Windows
        </h1>
        <p className="text-sm text-[#86868b] max-w-2xl mt-1 leading-relaxed">
          Im Projekt liegen ausführbare Starter für macOS, iOS-Simulator und Windows bereit.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-[#161617] border border-amber-400/35 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-white/10 text-white">
                  <Apple className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Apple macOS Starter</h3>
                  <span className="text-xs text-amber-400 font-mono">
                    start_dev_mac.command &amp; native .app
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-mono text-amber-400 font-bold">
                Nativ macOS
              </span>
            </div>

            <p className="text-xs text-[#86868b] leading-relaxed mb-4">
              Startet über <code className="text-white font-mono text-[11px]">GenerationZukunft_macOS.xcodeproj</code>,{' '}
              <code className="text-white font-mono text-[11px]">dist/macos/GenerationZukunft.app</code> oder das enthaltene Offline-WebBundle im Desktop-Fenster.
            </p>

            <div className="p-3.5 rounded-xl bg-black border border-white/10 font-mono text-xs text-amber-400 mb-4 flex items-center justify-between">
              <span className="truncate">{macCommand}</span>
              <button
                type="button"
                aria-label="macOS-Befehl kopieren"
                onClick={() => void copyCommand(macCommand, 'mac')}
                className="ml-2 p-1.5 text-[#86868b] hover:text-white rounded cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                {copiedKey === 'mac' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
            {copyFailedKey === 'mac' && (
              <p role="status" className="text-[11px] text-rose-400 mb-2">
                Zwischenablage blockiert. Befehl manuell markieren.
              </p>
            )}
          </div>

          <ul className="text-[11px] text-[#8e8e93] list-disc list-inside space-y-1">
            <li>Doppelklick auf <strong className="text-white">scripts/macos/start_dev_mac.command</strong> im Finder.</li>
            <li>Natives Universal-Bundle bauen: <strong className="text-white">bash scripts/macos/build_macos_app.sh</strong>.</li>
          </ul>
        </div>

        <div className="p-6 rounded-2xl bg-[#161617] border border-sky-400/35 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-white/10 text-white">
                  <Monitor className="w-6 h-6 text-sky-400" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Windows Starter &amp; .exe</h3>
                  <span className="text-xs text-sky-400 font-mono">
                    GenerationZukunft_Windows.bat
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-mono text-sky-400 font-bold">
                Windows .exe
              </span>
            </div>

            <p className="text-xs text-[#86868b] leading-relaxed mb-4">
              Erzeugt mit Windows-Bordmitteln die eigenständige{' '}
              <code className="text-white font-mono text-[11px]">dist\windows\GenerationZukunft.exe</code>{' '}
              oder startet direkt per{' '}
              <code className="text-white font-mono text-[11px]">GenerationZukunft_Windows.bat</code>.
            </p>

            <div className="p-3.5 rounded-xl bg-black border border-white/10 font-mono text-xs text-sky-400 mb-4 flex items-center justify-between">
              <span className="truncate">{winCommand}</span>
              <button
                type="button"
                aria-label="Windows-Befehl kopieren"
                onClick={() => void copyCommand(winCommand, 'win')}
                className="ml-2 p-1.5 text-[#86868b] hover:text-white rounded cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                {copiedKey === 'win' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
            {copyFailedKey === 'win' && (
              <p role="status" className="text-[11px] text-rose-400 mb-2">
                Zwischenablage blockiert. Befehl manuell markieren.
              </p>
            )}
          </div>

          <ul className="text-[11px] text-[#8e8e93] list-disc list-inside space-y-1">
            <li>Direkt spielen: <strong className="text-white">GenerationZukunft_Windows.bat</strong> doppelklicken.</li>
            <li>Einzelne Versand-.exe bauen: Obigen PowerShell-Befehl ausführen.</li>
          </ul>
        </div>
      </div>

      <div className="p-6 rounded-2xl bg-[#161617] border border-amber-400/30">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 text-amber-400">
            <Terminal className="w-5 h-5 shrink-0" />
            <span className="text-sm font-bold tracking-tight">
              Terminal Sync (Repository aktualisieren &amp; öffnen)
            </span>
          </div>
          <button
            type="button"
            onClick={() => void copyCommand(fullGitSyncCmd, 'sync')}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-400 text-black hover:bg-amber-300 transition-colors duration-150 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {copiedKey === 'sync' ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Kopiert!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Befehl kopieren</span>
              </>
            )}
          </button>
        </div>

        <p className="text-xs text-[#86868b] mb-3">
          Klont den aktuellen Stand von GitHub, wechselt in den Projektordner und öffnet Xcode:
        </p>

        <pre className="p-4 rounded-xl bg-black border border-white/10 font-mono text-xs text-amber-400/90 whitespace-pre-wrap break-all select-all">
          {fullGitSyncCmd}
        </pre>
      </div>

      <div className="p-6 rounded-2xl bg-[#161617] border border-white/10">
        <div className="flex items-center gap-2 mb-4">
          <FolderGit2 className="w-4 h-4 text-white" />
          <h3 className="text-sm font-bold text-white tracking-tight">
            Projektstruktur
          </h3>
        </div>

        <pre className="font-mono text-xs text-[#86868b] leading-relaxed bg-black/50 p-4 rounded-xl border border-white/5 overflow-x-auto">
{`rentenreform_game_JAG/
|-- GenerationZukunft_Windows.bat        # Windows 1-Klick-Starter
|-- GenerationZukunft_macOS.xcodeproj    # Apple macOS Xcode Projekt
|-- GenerationZukunft_iOS.xcodeproj      # Apple iOS Xcode Projekt
|-- targets/
|   |-- apple-shared/                    # WKWebView HTTP-Loopback & Haptics
|   |-- macos/                           # Natives AppKit-Fenster & WebBundle
|   |-- ios/                             # Natives UIKit-Target & WebBundle
|   \\-- windows/                         # C#-EXE-Host, Manifest & App-Icon
|-- scripts/
|   |-- build-web-and-sync.sh            # Web-Build + Bit-Paritaet macOS/iOS
|   |-- macos/build_macos_app.sh         # Erzeugt dist/macos/GenerationZukunft.app
|   |-- macos/start_dev_mac.command      # Apple macOS 1-Klick-Starter
|   |-- ios/start_simulator_ios.command  # Apple iOS Simulator Starter
|   \\-- windows/build_windows_exe.ps1    # Erzeugt dist/windows/GenerationZukunft.exe
|-- web/src/                             # TypeScript / React Simulation & UI
|-- artworks/                            # Optionale Artworks
|-- archive/flutter_prototype/           # Archivierter Flutter-/C++-Prototyp
\\-- docs/graphic_designer_briefing.md    # Grafik-Briefing`}
        </pre>
      </div>
    </div>
  );
};
