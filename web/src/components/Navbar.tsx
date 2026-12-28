import React, { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, Shield, Lock, Terminal, Settings } from 'lucide-react';
import { soundEngine } from '../utils/soundEffects';
import { hapticEngine } from '../utils/haptics';

export type AppTab = 'game' | 'citizen' | 'rules' | 'briefing' | 'export' | 'console';

interface NavbarProps {
  currentTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenWelcome?: () => void;
  currentYear: number;
  devMode: boolean;
  onToggleDevMode: () => void;
  score: number;
  errorCount?: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenSettings: () => void;
}

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 rounded-lg';

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onSelectTab,
  onOpenWelcome,
  currentYear,
  devMode,
  onToggleDevMode,
  score,
  errorCount = 0,
  soundEnabled,
  onToggleSound,
  onOpenSettings,
}) => {
  const [logoClicks, setLogoClicks] = useState(0);
  const [showSecretModal, setShowSecretModal] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [passcodeError, setPasscodeError] = useState(false);
  const logoResetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (logoResetTimerRef.current !== null) {
        window.clearTimeout(logoResetTimerRef.current);
      }
    };
  }, []);

  const handleLogoClick = () => {
    soundEngine.playClick();
    hapticEngine.light();
    if (logoResetTimerRef.current !== null) {
      window.clearTimeout(logoResetTimerRef.current);
    }
    const next = logoClicks + 1;
    if (next >= 5) {
      soundEngine.playVictory();
      hapticEngine.success();
      onToggleDevMode();
      setLogoClicks(0);
    } else {
      setLogoClicks(next);
      logoResetTimerRef.current = window.setTimeout(() => setLogoClicks(0), 3000);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showSecretModal) {
        setShowSecretModal(false);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        soundEngine.playVictory();
        hapticEngine.success();
        onToggleDevMode();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onToggleDevMode, showSecretModal]);

  const toggleSound = () => {
    hapticEngine.selection();
    onToggleSound();
  };

  const handlePasscodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcodeInput.trim().toUpperCase() === 'ECONOME2026') {
      soundEngine.playVictory();
      hapticEngine.success();
      onToggleDevMode();
      setShowSecretModal(false);
      setPasscodeInput('');
      setPasscodeError(false);
    } else {
      soundEngine.playAlert();
      hapticEngine.error();
      setPasscodeError(true);
    }
  };

  const handleNavTab = (tab: AppTab) => {
    hapticEngine.selection();
    onSelectTab(tab);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 apple-glass">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-8 px-4 sm:px-6 py-3.5">
          <button
            type="button"
            onClick={handleLogoClick}
            title={
              devMode
                ? 'Entwickler-Modus aktiv (Klick zum Beenden)'
                : 'Generation Zukunft'
            }
            className={`flex items-center gap-2.5 text-left cursor-pointer select-none whitespace-nowrap shrink-0 ${FOCUS_RING}`}
          >
            <div className="w-7 h-7 rounded-lg bg-amber-400 flex items-center justify-center text-black font-extrabold text-xs">
              GZ
            </div>
            <span className="text-sm font-bold tracking-tight text-[#f5f5f7]">
              Generation Zukunft
            </span>
          </button>

          <nav aria-label="Hauptnavigation" className="flex items-center gap-6 text-xs font-medium text-[#86868b] overflow-x-auto">
            {onOpenWelcome && (
              <button
                type="button"
                onClick={() => {
                  hapticEngine.selection();
                  onOpenWelcome();
                }}
                className={`hover:text-white transition-colors duration-150 whitespace-nowrap shrink-0 pb-1 cursor-pointer ${FOCUS_RING}`}
              >
                Start
              </button>
            )}

            <button
              type="button"
              onClick={() => handleNavTab('game')}
              aria-current={currentTab === 'game' ? 'page' : undefined}
              className={`hover:text-white transition-colors duration-150 whitespace-nowrap shrink-0 pb-1 cursor-pointer ${FOCUS_RING} ${
                currentTab === 'game'
                  ? 'text-white border-b border-amber-400 font-semibold'
                  : ''
              }`}
            >
              Kampagne {currentYear}
            </button>

            <button
              type="button"
              onClick={() => handleNavTab('citizen')}
              aria-current={currentTab === 'citizen' ? 'page' : undefined}
              className={`hover:text-white transition-colors duration-150 whitespace-nowrap shrink-0 pb-1 cursor-pointer ${FOCUS_RING} ${
                currentTab === 'citizen'
                  ? 'text-white border-b border-amber-400 font-semibold'
                  : ''
              }`}
            >
              Bürger-Lebenslauf
            </button>

            <button
              type="button"
              onClick={() => handleNavTab('rules')}
              aria-current={currentTab === 'rules' ? 'page' : undefined}
              className={`hover:text-white transition-colors duration-150 whitespace-nowrap shrink-0 pb-1 cursor-pointer ${FOCUS_RING} ${
                currentTab === 'rules'
                  ? 'text-white border-b border-amber-400 font-semibold'
                  : ''
              }`}
            >
              Regeln
            </button>

            {devMode && (
              <>
                <button
                  type="button"
                  onClick={() => handleNavTab('briefing')}
                  aria-current={currentTab === 'briefing' ? 'page' : undefined}
                  className={`hover:text-amber-400 transition-colors duration-150 whitespace-nowrap shrink-0 pb-1 cursor-pointer ${FOCUS_RING} ${
                    currentTab === 'briefing'
                      ? 'text-amber-400 border-b border-amber-400 font-semibold'
                      : 'text-amber-400/80'
                  }`}
                >
                  Grafik-Briefing
                </button>
                <button
                  type="button"
                  onClick={() => handleNavTab('export')}
                  aria-current={currentTab === 'export' ? 'page' : undefined}
                  className={`hover:text-amber-400 transition-colors duration-150 whitespace-nowrap shrink-0 pb-1 cursor-pointer ${FOCUS_RING} ${
                    currentTab === 'export'
                      ? 'text-amber-400 border-b border-amber-400 font-semibold'
                      : 'text-amber-400/80'
                  }`}
                >
                  Multiplattform
                </button>
                <button
                  type="button"
                  onClick={() => handleNavTab('console')}
                  aria-current={currentTab === 'console' ? 'page' : undefined}
                  className={`hover:text-amber-400 transition-colors duration-150 whitespace-nowrap shrink-0 pb-1 cursor-pointer inline-flex items-center gap-1.5 ${FOCUS_RING} ${
                    currentTab === 'console'
                      ? 'text-amber-400 border-b border-amber-400 font-semibold'
                      : 'text-amber-400/80'
                  }`}
                >
                  <span>Console Log</span>
                  {errorCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/30 font-mono text-[10px] tabular-nums">
                      {errorCount}
                    </span>
                  )}
                </button>
              </>
            )}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="hidden sm:inline text-xs font-mono tabular-nums text-[#86868b]">
              Score <strong className="text-amber-400">{score}</strong>
            </span>

            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? 'Ton stummschalten' : 'Ton aktivieren'}
              className={`p-2 text-[#86868b] hover:text-white hover:bg-white/5 transition-colors duration-150 cursor-pointer ${FOCUS_RING}`}
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4 text-red-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                hapticEngine.selection();
                onOpenSettings();
              }}
              aria-label="Einstellungen öffnen"
              title="Einstellungen"
              className={`p-2 text-[#86868b] hover:text-white hover:bg-white/5 transition-colors duration-150 cursor-pointer ${FOCUS_RING}`}
            >
              <Settings className="w-4 h-4" />
            </button>

            {devMode ? (
              <button
                type="button"
                onClick={onToggleDevMode}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-400 bg-amber-400/10 border border-amber-400/20 hover:bg-amber-400/20 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${FOCUS_RING}`}
              >
                <Lock className="w-3 h-3" />
                <span>Dev beenden</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPasscodeError(false);
                  setShowSecretModal(true);
                }}
                aria-label="Entwickler-Zugang"
                className={`p-2 text-white/30 hover:text-white/70 transition-colors duration-150 cursor-pointer ${FOCUS_RING}`}
              >
                <Terminal className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {showSecretModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dev-modal-title"
          onClick={() => setShowSecretModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm p-6 rounded-2xl bg-[#161617] border border-white/10 text-left shadow-2xl"
          >
            <div className="flex items-center gap-2 text-amber-400 mb-2">
              <Shield className="w-4 h-4" />
              <h3 id="dev-modal-title" className="text-sm font-bold text-white">
                Entwickler-Zugang
              </h3>
            </div>
            <p className="text-xs text-[#86868b] mb-4">
              Team-Kürzel <code className="text-amber-300 font-mono">ECONOME2026</code> eingeben oder Cmd/Ctrl+Shift+D drücken.
            </p>

            <form onSubmit={handlePasscodeSubmit}>
              <label htmlFor="dev-passcode-input" className="sr-only">
                Entwickler-Kürzel
              </label>
              <input
                id="dev-passcode-input"
                type="text"
                autoComplete="off"
                spellCheck={false}
                placeholder="Team-Kürzel eingeben..."
                value={passcodeInput}
                onChange={(e) => {
                  setPasscodeInput(e.target.value);
                  setPasscodeError(false);
                }}
                autoFocus
                className="w-full px-3 py-2 text-xs font-mono bg-black rounded-lg border border-white/20 text-white placeholder-white/40 focus:outline-none focus:border-amber-400 mb-2"
              />
              {passcodeError && (
                <p role="alert" className="text-[11px] text-red-400 mb-3">
                  Ungültiger Entwickler-Code.
                </p>
              )}
              <div className="flex justify-end gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setShowSecretModal(false)}
                  className={`px-3 py-1.5 text-xs text-[#86868b] hover:text-white cursor-pointer ${FOCUS_RING}`}
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  disabled={!passcodeInput.trim()}
                  className="px-4 py-1.5 text-xs font-semibold bg-amber-400 text-black rounded-lg hover:bg-amber-300 disabled:opacity-45 disabled:cursor-not-allowed transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  Entsperren
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
