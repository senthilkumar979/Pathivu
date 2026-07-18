import type { CaptureType } from '@padivu/shared';
import type { ThemeMode } from '@/lib/theme';
import type { AppSettings } from '@/contexts/SettingsContext/SettingsContext.types';

export interface SettingsFormState {
  titlePrefix: string;
  videoBitrate: string;
  audioBitrate: string;
  captureType: CaptureType;
  enableMic: boolean;
  themePreference: ThemeMode;
  maxStorageMb: string;
}

export function settingsToFormState(settings: AppSettings): SettingsFormState {
  return {
    titlePrefix: settings.titlePrefix,
    videoBitrate: String(settings.videoBitrate),
    audioBitrate: String(settings.audioBitrate),
    captureType: settings.captureType,
    enableMic: settings.enableMic,
    themePreference: settings.themePreference,
    maxStorageMb: String(Math.round(settings.maxStorageWarningThreshold / (1024 * 1024))),
  };
}

export function validateSettingsForm(form: SettingsFormState): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!form.titlePrefix.trim()) errors.titlePrefix = 'Title prefix is required';

  const videoBitrate = Number(form.videoBitrate);
  if (!Number.isFinite(videoBitrate) || videoBitrate < 100_000) {
    errors.videoBitrate = 'Enter a valid bitrate (min 100,000 bps)';
  }

  const audioBitrate = Number(form.audioBitrate);
  if (!Number.isFinite(audioBitrate) || audioBitrate < 32_000) {
    errors.audioBitrate = 'Enter a valid bitrate (min 32,000 bps)';
  }

  const maxStorageMb = Number(form.maxStorageMb);
  if (!Number.isFinite(maxStorageMb) || maxStorageMb < 1) {
    errors.maxStorageMb = 'Enter a threshold of at least 1 MB';
  }

  return errors;
}

export function formStateToSettings(form: SettingsFormState): Partial<AppSettings> {
  return {
    titlePrefix: form.titlePrefix.trim(),
    videoBitrate: Number(form.videoBitrate),
    audioBitrate: Number(form.audioBitrate),
    captureType: form.captureType,
    enableMic: form.enableMic,
    themePreference: form.themePreference,
    maxStorageWarningThreshold: Number(form.maxStorageMb) * 1024 * 1024,
  };
}
