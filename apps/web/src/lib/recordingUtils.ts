import {
  createDefaultTitle,
  DEFAULT_RECORDING_SETTINGS,
  generateId,
  type CaptureType,
  type Recording,
  type RecordingSettings,
} from '@padivu/shared';

interface VideoMetadata {
  duration: number;
  width: number;
  height: number;
}

export function isWebmFile(file: File): boolean {
  return file.type.startsWith('video/webm') || file.name.toLowerCase().endsWith('.webm');
}

const WEBM_EBML_HEADER = [0x1a, 0x45, 0xdf, 0xa3];

export async function hasWebmHeader(blob: Blob): Promise<boolean> {
  const header = new Uint8Array(await blob.slice(0, 4).arrayBuffer());
  return WEBM_EBML_HEADER.every((byte, index) => header[index] === byte);
}

export function createPlaybackBlob(buffer: ArrayBuffer, mimeType = 'video/webm'): Blob {
  return new Blob([buffer], { type: mimeType });
}

export function getResolutionLabel(settings: RecordingSettings): string {
  return `${settings.width}×${settings.height}`;
}

export async function getVideoMetadata(blob: Blob): Promise<VideoMetadata> {
  if (typeof document === 'undefined') {
    return { duration: 0, width: 0, height: 0 };
  }

  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const objectUrl = URL.createObjectURL(blob);

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      video.removeAttribute('src');
      video.load();
      video.remove();
    };

    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    video.onloadedmetadata = () => {
      const metadata = {
        duration: Number.isFinite(video.duration) ? video.duration : 0,
        width: video.videoWidth || DEFAULT_RECORDING_SETTINGS.width,
        height: video.videoHeight || DEFAULT_RECORDING_SETTINGS.height,
      };
      cleanup();
      resolve(metadata);
    };

    video.onerror = () => {
      cleanup();
      reject(new Error('Failed to read video metadata'));
    };

    video.src = objectUrl;
  });
}

interface CreateRecordingOptions {
  blob: Blob;
  title: string;
  captureType?: CaptureType;
  settings?: Partial<RecordingSettings>;
  duration?: number;
  thumbnail?: string;
}

export function createRecordingFromBlob({
  blob,
  title,
  captureType = 'tab',
  settings,
  duration = 0,
  thumbnail,
}: CreateRecordingOptions): Recording {
  const now = new Date().toISOString();
  const mergedSettings: RecordingSettings = {
    ...DEFAULT_RECORDING_SETTINGS,
    ...settings,
    width: settings?.width ?? DEFAULT_RECORDING_SETTINGS.width,
    height: settings?.height ?? DEFAULT_RECORDING_SETTINGS.height,
  };

  return {
    id: generateId(),
    title,
    status: 'completed',
    captureType,
    settings: mergedSettings,
    duration,
    fileSize: blob.size,
    thumbnail,
    createdAt: now,
    updatedAt: now,
    blob,
  };
}

export function createImportTitle(titlePrefix: string): string {
  return createDefaultTitle(titlePrefix);
}

export function downloadRecordingBlob(recording: Recording): void {
  const url = URL.createObjectURL(recording.blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${recording.title.replace(/[^\w\s-]/g, '').trim() || 'recording'}.webm`;
  anchor.click();
  URL.revokeObjectURL(url);
}
