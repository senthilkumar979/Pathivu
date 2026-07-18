import type { RecordingSettings } from '../types/recording.js';

export const DEFAULT_RECORDING_SETTINGS: RecordingSettings = {
  width: 1920,
  height: 1080,
  videoCodec: 'vp9',
  audioCodec: 'opus',
  videoBitrate: 6_000_000,
  audioBitrate: 160_000,
  mimeType: 'video/webm;codecs=vp9,opus',
} as const;

export const FALLBACK_RECORDING_SETTINGS: RecordingSettings = {
  width: 1920,
  height: 1080,
  videoCodec: 'vp8',
  audioCodec: 'opus',
  videoBitrate: 6_000_000,
  audioBitrate: 160_000,
  mimeType: 'video/webm;codecs=vp8,opus',
} as const;
