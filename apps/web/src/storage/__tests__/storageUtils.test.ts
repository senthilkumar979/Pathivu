import { describe, expect, it } from 'vitest';
import type { RecordingMetadata } from '@padivu/shared';
import { getTotalStorageUsed, isStorageNearLimit } from '../storageUtils';

const metadata = (fileSize: number): RecordingMetadata => ({
  id: crypto.randomUUID(),
  title: 'Test',
  status: 'completed',
  captureType: 'tab',
  settings: {
    width: 1920,
    height: 1080,
    videoCodec: 'vp9',
    audioCodec: 'opus',
    videoBitrate: 6_000_000,
    audioBitrate: 160_000,
    mimeType: 'video/webm;codecs=vp9,opus',
  },
  duration: 10,
  fileSize,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

describe('storageUtils', () => {
  it('sums file sizes for total storage used', () => {
    const total = getTotalStorageUsed([metadata(100), metadata(250)]);
    expect(total).toBe(350);
  });

  it('detects when storage is near the configured threshold', () => {
    expect(isStorageNearLimit(900, 1000)).toBe(false);
    expect(isStorageNearLimit(1000, 1000)).toBe(true);
    expect(isStorageNearLimit(1200, 1000)).toBe(true);
  });

  it('ignores non-positive thresholds', () => {
    expect(isStorageNearLimit(9999, 0)).toBe(false);
    expect(isStorageNearLimit(9999, -1)).toBe(false);
  });
});
