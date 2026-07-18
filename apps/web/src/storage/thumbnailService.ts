const THUMBNAIL_SEEK_SECONDS = 1;
const THUMBNAIL_JPEG_QUALITY = 0.7;
const THUMBNAIL_TIMEOUT_MS = 15_000;
const FALLBACK_WIDTH = 320;
const FALLBACK_HEIGHT = 180;

export async function generateThumbnail(blob: Blob): Promise<string> {
  if (typeof document === 'undefined') {
    throw new Error('Thumbnail generation requires a browser environment');
  }

  if (blob.size === 0) {
    throw new Error('Failed to generate thumbnail from video');
  }

  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const objectUrl = URL.createObjectURL(blob);
    let settled = false;

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      video.removeAttribute('src');
      video.load();
      video.remove();
    };

    const finish = (result: string | Error) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      cleanup();
      if (result instanceof Error) reject(result);
      else resolve(result);
    };

    const handleError = () => {
      finish(new Error('Failed to generate thumbnail from video'));
    };

    const captureFrame = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || FALLBACK_WIDTH;
        canvas.height = video.videoHeight || FALLBACK_HEIGHT;

        const context = canvas.getContext('2d');
        if (!context) {
          handleError();
          return;
        }

        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        finish(canvas.toDataURL('image/jpeg', THUMBNAIL_JPEG_QUALITY));
      } catch {
        handleError();
      }
    };

    const timeoutId = window.setTimeout(handleError, THUMBNAIL_TIMEOUT_MS);

    video.preload = 'auto';
    video.muted = true;
    video.playsInline = true;

    video.onloadedmetadata = () => {
      const seekTarget = Number.isFinite(video.duration) && video.duration > 0
        ? Math.min(THUMBNAIL_SEEK_SECONDS, Math.max(0, video.duration - 0.1))
        : 0;
      video.currentTime = seekTarget;
    };

    video.onseeked = captureFrame;
    video.onerror = handleError;

    video.onloadeddata = () => {
      if (video.currentTime === 0 && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        captureFrame();
      }
    };

    video.src = objectUrl;
    video.load();
  });
}

// Phase 4: revoke object URLs created for video playback when components unmount
// or when switching recordings — e.g. URL.revokeObjectURL(url) in useEffect cleanup.
