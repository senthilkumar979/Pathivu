import { detectCodecSupport, ErrorMessages } from '@padivu/shared';

export type RecorderState = 'inactive' | 'recording' | 'paused';

export interface RecorderOptions {
  videoBitrate: number;
  audioBitrate: number;
}

export interface RecorderHandle {
  state: RecorderState;
  start: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => Promise<Blob>;
  dispose: () => void;
}

function resolveMimeType(): string {
  const { preferredSettings, supportedMimeTypes } = detectCodecSupport();

  if (MediaRecorder.isTypeSupported(preferredSettings.mimeType)) {
    return preferredSettings.mimeType;
  }

  const fallback = supportedMimeTypes.find((type) => MediaRecorder.isTypeSupported(type));
  if (fallback) return fallback;

  throw new Error(ErrorMessages.CODEC_NOT_SUPPORTED);
}

export function createRecorder(stream: MediaStream, options: RecorderOptions): RecorderHandle {
  const mimeType = resolveMimeType();

  const chunks: Blob[] = [];
  let recorder: MediaRecorder;
  let stopResolver: ((blob: Blob) => void) | null = null;
  let stopRejecter: ((error: Error) => void) | null = null;

  try {
    recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: options.videoBitrate,
      audioBitsPerSecond: options.audioBitrate,
    });
  } catch {
    throw new Error(ErrorMessages.MEDIA_RECORDER_ERROR);
  }

  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  recorder.onerror = () => {
    stopRejecter?.(new Error(ErrorMessages.MEDIA_RECORDER_ERROR));
  };

  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: mimeType });
    stopResolver?.(blob);
  };

  const getState = (): RecorderState => {
    if (recorder.state === 'recording') return 'recording';
    if (recorder.state === 'paused') return 'paused';
    return 'inactive';
  };

  return {
    get state() {
      return getState();
    },
    start: () => {
      if (recorder.state === 'inactive') {
        recorder.start(1000);
      }
    },
    pause: () => {
      if (recorder.state === 'recording') {
        recorder.pause();
      }
    },
    resume: () => {
      if (recorder.state === 'paused') {
        recorder.resume();
      }
    },
    stop: () =>
      new Promise<Blob>((resolve, reject) => {
        stopResolver = resolve;
        stopRejecter = reject;

        if (recorder.state === 'inactive') {
          resolve(new Blob(chunks, { type: mimeType }));
          return;
        }

        const timeoutId = window.setTimeout(() => {
          stopRejecter?.(new Error(ErrorMessages.MEDIA_RECORDER_ERROR));
        }, 15_000);

        const resolveBlob = (blob: Blob) => {
          window.clearTimeout(timeoutId);
          resolve(blob);
        };

        const rejectStop = (error: Error) => {
          window.clearTimeout(timeoutId);
          reject(error);
        };

        stopResolver = resolveBlob;
        stopRejecter = rejectStop;
        recorder.stop();
      }),
    dispose: () => {
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
    },
  };
}

export function getBlobDuration(blob: Blob): Promise<number> {
  const DURATION_TIMEOUT_MS = 3_000;

  return new Promise((resolve) => {
    const video = document.createElement('video');
    const objectUrl = URL.createObjectURL(blob);
    let settled = false;

    const finish = (duration: number) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      URL.revokeObjectURL(objectUrl);
      video.removeAttribute('src');
      video.load();
      video.remove();
      resolve(duration);
    };

    const timeoutId = window.setTimeout(() => {
      finish(0);
    }, DURATION_TIMEOUT_MS);

    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    video.onloadedmetadata = () => {
      finish(Number.isFinite(video.duration) ? video.duration : 0);
    };

    video.onerror = () => {
      finish(0);
    };

    video.src = objectUrl;
    if (typeof video.load === 'function') {
      video.load();
    }
  });
}
