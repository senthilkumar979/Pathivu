import {
  DEFAULT_RECORDING_SETTINGS,
  FALLBACK_RECORDING_SETTINGS,
} from '../constants/recording.js';
import type { RecordingSettings } from '../types/recording.js';

export interface CodecSupportResult {
  isSupported: boolean;
  preferredSettings: RecordingSettings;
  supportedMimeTypes: string[];
}

export function detectCodecSupport(): CodecSupportResult {
  const supportedMimeTypes: string[] = [];

  if (typeof MediaRecorder === 'undefined') {
    return {
      isSupported: false,
      preferredSettings: FALLBACK_RECORDING_SETTINGS,
      supportedMimeTypes,
    };
  }

  const candidates = [
    DEFAULT_RECORDING_SETTINGS.mimeType,
    FALLBACK_RECORDING_SETTINGS.mimeType,
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];

  for (const mimeType of candidates) {
    if (MediaRecorder.isTypeSupported(mimeType)) {
      supportedMimeTypes.push(mimeType);
    }
  }

  const prefersVp9 = supportedMimeTypes.some((type) => type.includes('vp9'));

  return {
    isSupported: supportedMimeTypes.length > 0,
    preferredSettings: prefersVp9 ? DEFAULT_RECORDING_SETTINGS : FALLBACK_RECORDING_SETTINGS,
    supportedMimeTypes,
  };
}
