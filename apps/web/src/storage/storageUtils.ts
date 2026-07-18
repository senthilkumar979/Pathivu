import type { RecordingMetadata } from '@padivu/shared';

export function getTotalStorageUsed(recordings: RecordingMetadata[]): number {
  return recordings.reduce((total, recording) => total + recording.fileSize, 0);
}

export function isStorageNearLimit(used: number, threshold: number): boolean {
  if (threshold <= 0) return false;
  return used >= threshold;
}

export function isQuotaExceededError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'QuotaExceededError';
}
