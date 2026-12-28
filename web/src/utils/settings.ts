export const MIN_TOTAL_ROUNDS = 10;
export const MAX_TOTAL_ROUNDS = 40;
export const DEFAULT_TOTAL_ROUNDS = 19; // 2026 bis 2045
export const CAMPAIGN_START_YEAR = 2026;

export interface AppSettings {
  showTurnFeedbackModal: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  totalRounds: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  showTurnFeedbackModal: true,
  soundEnabled: true,
  hapticsEnabled: true,
  totalRounds: DEFAULT_TOTAL_ROUNDS,
};

const STORAGE_KEY = 'gz_settings_v1';

export function clampTotalRounds(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_TOTAL_ROUNDS;
  return Math.max(MIN_TOTAL_ROUNDS, Math.min(MAX_TOTAL_ROUNDS, Math.round(value)));
}

export function getTargetYear(totalRounds: number): number {
  return CAMPAIGN_START_YEAR + clampTotalRounds(totalRounds);
}

export function loadSettings(): AppSettings {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_SETTINGS };
  }
  try {
    const storage = window.localStorage;
    if (!storage) return { ...DEFAULT_SETTINGS };
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettings> | null;
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_SETTINGS };
    }
    return {
      showTurnFeedbackModal:
        typeof parsed.showTurnFeedbackModal === 'boolean'
          ? parsed.showTurnFeedbackModal
          : DEFAULT_SETTINGS.showTurnFeedbackModal,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : DEFAULT_SETTINGS.soundEnabled,
      hapticsEnabled:
        typeof parsed.hapticsEnabled === 'boolean'
          ? parsed.hapticsEnabled
          : DEFAULT_SETTINGS.hapticsEnabled,
      totalRounds:
        typeof parsed.totalRounds === 'number'
          ? clampTotalRounds(parsed.totalRounds)
          : DEFAULT_SETTINGS.totalRounds,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): AppSettings {
  const normalized: AppSettings = {
    showTurnFeedbackModal: Boolean(settings.showTurnFeedbackModal),
    soundEnabled: Boolean(settings.soundEnabled),
    hapticsEnabled: Boolean(settings.hapticsEnabled),
    totalRounds: clampTotalRounds(settings.totalRounds),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage?.setItem(STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Speicherfehler im Privatmodus / WebView still abfangen
    }
  }
  return normalized;
}

export function resetSettings(): AppSettings {
  const defaults = { ...DEFAULT_SETTINGS };
  return saveSettings(defaults);
}
