const WEBM_BASE_MIME = 'video/webm';

export function normalizeVideoMimeType(mimeType?: string | null): string {
  if (!mimeType) return WEBM_BASE_MIME;
  const normalized = mimeType.trim().toLowerCase();
  if (normalized.startsWith('video/webm')) return WEBM_BASE_MIME;
  return mimeType;
}
