import type { CaptureType } from '@padivu/shared';
import { DEFAULT_RECORDING_SETTINGS } from '@padivu/shared';
import type { ThemeMode } from '@/lib/theme';

export const SETTINGS_STORAGE_KEY = 'padivu-settings';

export interface AppSettings {
  titlePrefix: string;
  videoBitrate: number;
  audioBitrate: number;
  captureType: CaptureType;
  enableMic: boolean;
  themePreference: ThemeMode;
  maxStorageWarningThreshold: number;
  width: number;
  height: number;
  videoCodec: string;
  audioCodec: string;
  mimeType: string;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  titlePrefix: 'Recording',
  videoBitrate: DEFAULT_RECORDING_SETTINGS.videoBitrate,
  audioBitrate: DEFAULT_RECORDING_SETTINGS.audioBitrate,
  captureType: 'tab',
  enableMic: true,
  themePreference: 'system',
  maxStorageWarningThreshold: 500 * 1024 * 1024,
  width: DEFAULT_RECORDING_SETTINGS.width,
  height: DEFAULT_RECORDING_SETTINGS.height,
  videoCodec: DEFAULT_RECORDING_SETTINGS.videoCodec,
  audioCodec: DEFAULT_RECORDING_SETTINGS.audioCodec,
  mimeType: DEFAULT_RECORDING_SETTINGS.mimeType,
};

export interface SettingsContextValue {
  settings: AppSettings;
  updateSettings: (partial: Partial<AppSettings>) => void;
  resetSettings: () => void;
}
