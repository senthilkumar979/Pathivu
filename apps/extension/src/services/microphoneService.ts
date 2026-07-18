import { ErrorMessages } from '@padivu/shared';

const MICROPHONE_CONSTRAINTS: MediaStreamConstraints = {
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  },
  video: false,
};

export function mapMicrophoneError(error: unknown): string {
  if (error instanceof DOMException && error.name === 'NotAllowedError') {
    return ErrorMessages.MIC_DENIED;
  }

  return ErrorMessages.MIC_UNAVAILABLE;
}

export async function warmUpMicrophonePermission(): Promise<{
  granted: boolean;
  error?: string;
}> {
  if (!navigator.mediaDevices?.getUserMedia) {
    return { granted: false, error: ErrorMessages.MIC_UNAVAILABLE };
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia(MICROPHONE_CONSTRAINTS);
    for (const track of stream.getTracks()) {
      track.stop();
    }
    return { granted: true };
  } catch (error: unknown) {
    return { granted: false, error: mapMicrophoneError(error) };
  }
}
