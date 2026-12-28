import React, { useEffect } from 'react';
import {
  RotateCcw,
  Settings,
  Smartphone,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
  MessageSquareText,
} from 'lucide-react';
import {
  AppSettings,
  DEFAULT_TOTAL_ROUNDS,
  getTargetYear,
  MAX_TOTAL_ROUNDS,
  MIN_TOTAL_ROUNDS,
} from '../utils/settings';
import { hapticEngine } from '../utils/haptics';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  currentYear: number;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetDefaults: () => void;
  onRestartCampaign: () => void;
}

interface SettingToggleProps {
  id: string;
  checked: boolean;
  title: string;
  description: string;
  icon: React.ReactNode;
  onToggle: () => void;
}

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70';

const SettingToggleRow: React.FC<SettingToggleProps> = ({
  id,
  checked,
  title,
  description,
  icon,
  onToggle,
}) => {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5 border-b border-white/10 last:border-b-0">
      <div className="flex items-start gap-3 min-w-0">
        <div className="mt-0.5 text-[#86868b] shrink-0">{icon}</div>
        <div className="space-y-0.5">
          <label
            htmlFor={id}
            className="text-xs font-semibold text-[#f5f5f7] cursor-pointer block"
          >
            {title}
          </label>
          <p className="text-[11px] text-[#86868b] leading-relaxed">{description}</p>
        </div>
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-150 cursor-pointer ${FOCUS_RING} ${
          checked
            ? 'bg-amber-400 border-amber-400'
            : 'bg-white/10 border-white/15 hover:bg-white/15'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full transition-transform duration-150 ${
            checked ? 'translate-x-6 bg-black' : 'translate-x-1 bg-white/80'
          }`}
        />
      </button>
    </div>
  );
};

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  currentYear,
  onClose,
  onUpdateSettings,
  onResetDefaults,
  onRestartCampaign,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const targetYear = getTargetYear(settings.totalRounds);
  const campaignInProgress = currentYear > 2026;
  const targetAlreadyReached = campaignInProgress && targetYear <= currentYear;
  const roundsDiffFromDefault = settings.totalRounds - DEFAULT_TOTAL_ROUNDS;

  const handleToggle = (key: 'showTurnFeedbackModal' | 'soundEnabled' | 'hapticsEnabled') => {
    hapticEngine.selection();
    onUpdateSettings({ [key]: !settings[key] });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#161617] border border-white/10 text-left shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Settings className="w-4 h-4 text-amber-400" />
            <h2 id="settings-modal-title" className="text-sm font-bold text-[#f5f5f7]">
              Einstellungen
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Einstellungen schließen"
            className={`p-1.5 rounded-lg text-[#86868b] hover:text-white hover:bg-white/5 transition-colors duration-150 cursor-pointer ${FOCUS_RING}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-4 space-y-5">
          {/* Gesamt-Rundenzahl Slider */}
          <div className="p-4 rounded-xl bg-black/45 border border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <SlidersHorizontal className="w-4 h-4 text-amber-400 shrink-0" />
                <label
                  htmlFor="settings-total-rounds"
                  className="text-xs font-semibold text-[#f5f5f7]"
                >
                  Gesamt-Rundenzahl
                </label>
              </div>
              <div className="text-right font-mono tabular-nums shrink-0">
                <span className="text-sm font-bold text-amber-400">
                  {settings.totalRounds} Runden
                </span>
                <span className="block text-[10px] text-[#86868b]">
                  Zieljahr {targetYear}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <input
                id="settings-total-rounds"
                type="range"
                min={MIN_TOTAL_ROUNDS}
                max={MAX_TOTAL_ROUNDS}
                step={1}
                value={settings.totalRounds}
                onChange={(e) => {
                  hapticEngine.triggerThrottled('selection', 60);
                  onUpdateSettings({ totalRounds: Number(e.target.value) });
                }}
                aria-valuetext={`${settings.totalRounds} Runden bis Jahr ${targetYear}`}
                className={`w-full h-5 bg-transparent accent-amber-400 cursor-pointer appearance-none [&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-white/15 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:-mt-[5px] [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-amber-400 [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#161617] [&::-webkit-slider-thumb]:shadow-sm [&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-white/15 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-amber-400 [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-[#161617] ${FOCUS_RING}`}
              />
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-[#86868b] tabular-nums">
                <span className="whitespace-nowrap">{MIN_TOTAL_ROUNDS} (2036)</span>
                <span className={`whitespace-nowrap ${roundsDiffFromDefault === 0 ? 'text-amber-400' : ''}`}>
                  {DEFAULT_TOTAL_ROUNDS} (Standard)
                </span>
                <span className="whitespace-nowrap">{MAX_TOTAL_ROUNDS} (2066)</span>
              </div>
            </div>

            <p className="text-[11px] text-[#86868b] leading-relaxed">
              Jede zusätzliche Runde bringt eine weitere Jahreswertung und steigert den erreichbaren Score.
            </p>

            {targetAlreadyReached && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-white/10">
                <p className="text-[11px] text-amber-300 leading-snug">
                  Zieljahr {targetYear} ist bereits erreicht. Die nächste Entscheidung schließt den Durchgang ab.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onRestartCampaign();
                    onClose();
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-amber-400/15 text-amber-300 border border-amber-400/30 hover:bg-amber-400/25 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${FOCUS_RING}`}
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Neu starten</span>
                </button>
              </div>
            )}
          </div>

          {/* Schalter-Optionen */}
          <div className="rounded-xl bg-black/30 border border-white/10 px-4">
            <SettingToggleRow
              id="setting-turn-feedback"
              checked={settings.showTurnFeedbackModal}
              title="Runden-Rückmeldung als Popup"
              description="Zeigt nach jeder Option ein Fenster mit Veränderungen und Auswirkungen."
              icon={<MessageSquareText className="w-4 h-4" />}
              onToggle={() => handleToggle('showTurnFeedbackModal')}
            />

            <SettingToggleRow
              id="setting-sound"
              checked={settings.soundEnabled}
              title="Soundeffekte"
              description="Akustische Rückmeldung bei Klicks, Karten, Rundenwechsel und Warnungen."
              icon={
                settings.soundEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4 text-red-400" />
                )
              }
              onToggle={() => handleToggle('soundEnabled')}
            />

            <SettingToggleRow
              id="setting-haptics"
              checked={settings.hapticsEnabled}
              title="Haptisches Feedback"
              description="Kurze Vibration auf unterstützten Apple- und Mobilgeräten."
              icon={<Smartphone className="w-4 h-4" />}
              onToggle={() => handleToggle('hapticsEnabled')}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-white/10 bg-black/25">
          <button
            type="button"
            onClick={() => {
              hapticEngine.light();
              onResetDefaults();
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[#86868b] hover:text-white hover:bg-white/5 transition-colors duration-150 cursor-pointer ${FOCUS_RING}`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Standardwerte</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 text-black hover:bg-amber-300 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Fertig
          </button>
        </div>
      </div>
    </div>
  );
};
