import type { CaptureType } from '@padivu/shared';
import type { ExtensionSettings } from '@/types/extension';

export const DEFAULT_EXTENSION_SETTINGS: ExtensionSettings = {
  webAppUrl: 'http://localhost:3000',
  videoBitrate: 6_000_000,
  audioBitrate: 160_000,
  captureType: 'tab',
  enableMic: true,
};

export const SETTINGS_STORAGE_KEY = 'padivu-extension-settings';

export const CAPTURE_TYPE_OPTIONS: { value: CaptureType; label: string; description: string }[] = [
  {
    value: 'tab',
    label: 'Chrome tab',
    description: 'Pre-selects the active tab in the picker. You can choose another source.',
  },
  {
    value: 'window',
    label: 'Browser window',
    description: 'Pre-selects browser window capture. You can choose another source.',
  },
  {
    value: 'screen',
    label: 'Entire screen',
    description: 'Pre-selects full-screen capture. You can choose another source.',
  },
];

export const CHUNK_SIZE_BYTES = 512 * 1024;

export const OFFSCREEN_DOCUMENT_PATH = 'src/offscreen/offscreen.html';
