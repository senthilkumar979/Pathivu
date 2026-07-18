import { afterEach, describe, expect, it, vi } from 'vitest';

import { detectCodecSupport } from './detectCodecSupport.js';
import { DEFAULT_RECORDING_SETTINGS, FALLBACK_RECORDING_SETTINGS } from '../constants/recording.js';

describe('detectCodecSupport', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns unsupported when MediaRecorder is undefined', () => {
    vi.stubGlobal('MediaRecorder', undefined);

    const result = detectCodecSupport();

    expect(result.isSupported).toBe(false);
    expect(result.preferredSettings).toEqual(FALLBACK_RECORDING_SETTINGS);
    expect(result.supportedMimeTypes).toEqual([]);
  });

  it('prefers VP9 when supported', () => {
    vi.stubGlobal('MediaRecorder', {
      isTypeSupported: (mimeType: string) => mimeType.includes('vp9'),
    });

    const result = detectCodecSupport();

    expect(result.isSupported).toBe(true);
    expect(result.preferredSettings).toEqual(DEFAULT_RECORDING_SETTINGS);
    expect(result.supportedMimeTypes.some((type) => type.includes('vp9'))).toBe(true);
  });

  it('falls back to VP8 when VP9 is not supported', () => {
    vi.stubGlobal('MediaRecorder', {
      isTypeSupported: (mimeType: string) => mimeType.includes('vp8') || mimeType === 'video/webm',
    });

    const result = detectCodecSupport();

    expect(result.isSupported).toBe(true);
    expect(result.preferredSettings).toEqual(FALLBACK_RECORDING_SETTINGS);
    expect(result.supportedMimeTypes.some((type) => type.includes('vp9'))).toBe(false);
  });

  it('returns empty support when no codecs are available', () => {
    vi.stubGlobal('MediaRecorder', {
      isTypeSupported: () => false,
    });

    const result = detectCodecSupport();

    expect(result.isSupported).toBe(false);
    expect(result.supportedMimeTypes).toEqual([]);
  });
});
