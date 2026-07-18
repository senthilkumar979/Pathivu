import type { CaptureType } from '@padivu/shared';
import { ErrorMessages } from '@padivu/shared';
import { mapMicrophoneError } from '@/services/microphoneService';

export interface CaptureOptions {
  captureType: CaptureType;
  enableMic: boolean;
}

export interface CaptureResult {
  displayStream: MediaStream;
  micStream: MediaStream | null;
  micWarning: string | null;
  tabAudioWarning: string | null;
}

type ChromeDisplayMediaStreamOptions = DisplayMediaStreamOptions & {
  preferCurrentTab?: boolean;
  selfBrowserSurface?: 'include' | 'exclude';
};

export type DisplayMediaConstraintVariant = 'default' | 'videoOnly';

function isRetriableCaptureError(error: unknown): boolean {
  if (!(error instanceof DOMException)) return false;
  return error.name === 'NotReadableError' || error.name === 'OverconstrainedError';
}

export function getDisplayMediaConstraints(
  captureType: CaptureType,
  variant: DisplayMediaConstraintVariant = 'default',
): ChromeDisplayMediaStreamOptions {
  const video =
    variant === 'videoOnly'
      ? true
      : {
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          frameRate: { ideal: 30 },
        };

  const audio = variant === 'default';

  if (captureType === 'tab') {
    return {
      video,
      audio,
      preferCurrentTab: true,
      selfBrowserSurface: 'include',
    };
  }

  if (captureType === 'window') {
    return {
      video,
      audio,
      preferCurrentTab: false,
    };
  }

  return {
    video,
    audio,
    preferCurrentTab: false,
  };
}

export function mapCaptureError(error: unknown): string {
  if (error instanceof Error) {
    const knownMessages = new Set<string>(Object.values(ErrorMessages));
    if (knownMessages.has(error.message)) {
      return error.message;
    }
  }

  if (!(error instanceof DOMException)) {
    return error instanceof Error ? error.message : ErrorMessages.CAPTURE_FAILED;
  }

  const message = error.message.toLowerCase();

  switch (error.name) {
    case 'NotAllowedError':
      if (message.includes('dismiss') || message.includes('cancel')) {
        return ErrorMessages.CAPTURE_CANCELLED;
      }
      return ErrorMessages.PERMISSION_DENIED;
    case 'AbortError':
      return ErrorMessages.CAPTURE_CANCELLED;
    case 'NotReadableError':
      return ErrorMessages.CAPTURE_NOT_READABLE;
    case 'OverconstrainedError':
      return ErrorMessages.CAPTURE_OVERCONSTRAINED;
    case 'NotFoundError':
      return ErrorMessages.CAPTURE_FAILED;
    default:
      return ErrorMessages.CAPTURE_FAILED;
  }
}

export function validateDisplayStream(stream: MediaStream): void {
  const videoTrack = stream.getVideoTracks()[0];
  if (!videoTrack) {
    throw new Error(ErrorMessages.CAPTURE_FAILED);
  }

  if (videoTrack.readyState === 'ended') {
    throw new Error(ErrorMessages.CAPTURE_NOT_READABLE);
  }
}

export function createStreamEndedGuard(stream: MediaStream): {
  assertActive: () => void;
  dispose: () => void;
} {
  const videoTrack = stream.getVideoTracks()[0];
  let ended = !videoTrack || videoTrack.readyState === 'ended';

  const onEnded = () => {
    ended = true;
  };

  videoTrack?.addEventListener('ended', onEnded);

  return {
    assertActive: () => {
      if (!videoTrack || ended || videoTrack.readyState === 'ended') {
        throw new Error(ErrorMessages.CAPTURE_NOT_READABLE);
      }
    },
    dispose: () => {
      videoTrack?.removeEventListener('ended', onEnded);
    },
  };
}

export const CAPTURE_PICKER_TIMEOUT_MS = 60_000;

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error(message));
    }, timeoutMs);

    promise.then(
      (value) => {
        clearTimeout(timeout);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timeout);
        reject(error instanceof Error ? error : new Error(message));
      },
    );
  });
}

export async function captureDisplayMedia(captureType: CaptureType): Promise<MediaStream> {
  const variants: DisplayMediaConstraintVariant[] = ['default', 'videoOnly'];
  let lastError: unknown;

  for (const variant of variants) {
    try {
      const stream = await withTimeout(
        navigator.mediaDevices.getDisplayMedia(getDisplayMediaConstraints(captureType, variant)),
        CAPTURE_PICKER_TIMEOUT_MS,
        ErrorMessages.CAPTURE_TIMEOUT,
      );
      validateDisplayStream(stream);
      return stream;
    } catch (error) {
      lastError = error;
      const mapped = mapCaptureError(error);

      if (mapped === ErrorMessages.CAPTURE_CANCELLED || mapped === ErrorMessages.PERMISSION_DENIED) {
        throw new Error(mapped);
      }

      if (!isRetriableCaptureError(error) || variant === 'videoOnly') {
        throw new Error(mapped);
      }
    }
  }

  throw new Error(mapCaptureError(lastError));
}

export async function captureMicrophone(): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: false,
    });
  } catch (error) {
    throw new Error(mapMicrophoneError(error));
  }
}

export async function startCapture(options: CaptureOptions): Promise<CaptureResult> {
  let micStream: MediaStream | null = null;
  let micWarning: string | null = null;

  if (options.enableMic) {
    try {
      micStream = await captureMicrophone();
    } catch (error) {
      micStream = null;
      micWarning = error instanceof Error ? error.message : ErrorMessages.MIC_UNAVAILABLE;
    }
  }

  try {
    const displayStream = await captureDisplayMedia(options.captureType);
    const tabAudioWarning =
      displayStream.getAudioTracks().length === 0 ? ErrorMessages.TAB_AUDIO_MISSING : null;

    return { displayStream, micStream, micWarning, tabAudioWarning };
  } catch (error) {
    if (micStream) {
      for (const track of micStream.getTracks()) {
        track.stop();
      }
    }
    throw error;
  }
}

export function stopCaptureStreams(result: CaptureResult | null): void {
  if (!result) return;

  for (const track of result.displayStream.getTracks()) {
    track.stop();
  }

  if (result.micStream) {
    for (const track of result.micStream.getTracks()) {
      track.stop();
    }
  }
}

export function inferCaptureTypeFromStream(stream: MediaStream): CaptureType {
  const videoTrack = stream.getVideoTracks()[0];
  const settings = videoTrack?.getSettings();

  if (settings?.displaySurface === 'browser') return 'tab';
  if (settings?.displaySurface === 'window') return 'window';
  return 'screen';
}
