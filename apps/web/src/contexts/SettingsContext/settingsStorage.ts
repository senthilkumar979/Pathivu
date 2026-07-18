import { DEFAULT_APP_SETTINGS, SETTINGS_STORAGE_KEY, type AppSettings } from './SettingsContext.types';

function isAppSettings(value: unknown): value is AppSettings {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<AppSettings>;
  return (
    typeof candidate.titlePrefix === 'string' &&
    typeof candidate.videoBitrate === 'number' &&
    typeof candidate.audioBitrate === 'number' &&
    typeof candidate.captureType === 'string' &&
    typeof candidate.enableMic === 'boolean' &&
    typeof candidate.themePreference === 'string' &&
    typeof candidate.maxStorageWarningThreshold === 'number'
  );
}

export function loadSettingsFromStorage(): AppSettings {
  if (typeof window === 'undefined') return DEFAULT_APP_SETTINGS;

  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_APP_SETTINGS;

    const parsed: unknown = JSON.parse(raw);
    if (!isAppSettings(parsed)) return DEFAULT_APP_SETTINGS;

    return { ...DEFAULT_APP_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_APP_SETTINGS;
  }
}

export function saveSettingsToStorage(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}
