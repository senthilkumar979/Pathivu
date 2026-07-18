import { describe, expect, it } from 'vitest';
import { normalizeVideoMimeType } from './normalizeVideoMimeType';

describe('normalizeVideoMimeType', () => {
  it('normalizes webm codec strings to base mime type', () => {
    expect(normalizeVideoMimeType('video/webm;codecs=vp9,opus')).toBe('video/webm');
  });

  it('returns base mime type for empty values', () => {
    expect(normalizeVideoMimeType()).toBe('video/webm');
    expect(normalizeVideoMimeType(null)).toBe('video/webm');
  });
});
