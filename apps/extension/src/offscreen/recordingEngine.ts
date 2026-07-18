import type { CaptureType } from '@padivu/shared';
import { createDefaultTitle, detectCodecSupport, ErrorMessages } from '@padivu/shared';
import { mixAudioStreams } from '@/services/audioMixerService';
import {
  createStreamEndedGuard,
  inferCaptureTypeFromStream,
  startCapture,
  stopCaptureStreams,
  validateDisplayStream,
  type CaptureResult,
} from '@/services/captureService';
import { createRecorder, type RecorderHandle } from '@/services/recorderService';
import { CHUNK_SIZE_BYTES } from '@/constants/defaults';
import type { RecordingDataChunkPayload, StartRecordingPayload } from '@/types/extension';
import { ExtensionMessageType, type ExtensionMessage } from '@/types/extension';
import { blobToArrayBuffers, encodeTransferChunkData } from '@/utils/chunkUtils';
import { logTransferStep } from '@/utils/transferDebug';

/** Chrome extension messages handle ~64 MB; use a single payload when possible. */
const SINGLE_MESSAGE_BYTE_LIMIT = 48 * 1024 * 1024;

interface EngineState {
  capture: CaptureResult | null;
  mixerDispose: (() => void) | null;
  recorder: RecorderHandle | null;
  startedAt: number;
  pausedAt: number | null;
  totalPausedMs: number;
  captureType: CaptureType;
  title: string;
}

let engineState: EngineState | null = null;

function getElapsedSeconds(): number {
  if (!engineState) return 0;

  const now = Date.now();
  const pausedExtra = engineState.pausedAt ? now - engineState.pausedAt : 0;
  const elapsedMs = now - engineState.startedAt - engineState.totalPausedMs - pausedExtra;
  return Math.max(0, Math.floor(elapsedMs / 1000));
}

function sendToBackground(message: ExtensionMessage): void {
  void chrome.runtime.sendMessage(message);
}

interface BackgroundAck {
  ok?: boolean;
  error?: string;
}

async function sendToBackgroundWithAck(message: ExtensionMessage): Promise<void> {
  const response = (await chrome.runtime.sendMessage(message));
  if (response?.ok === false) {
    throw new Error(response.error ?? 'Background rejected message');
  }
}

function traceOffscreen(step: string, detail?: string): void {
  void logTransferStep(step, detail);
  sendToBackground({
    type: ExtensionMessageType.TRANSFER_TRACE,
    payload: { step, detail },
  });
}

function cleanup(): void {
  if (!engineState) return;

  engineState.recorder?.dispose();
  engineState.mixerDispose?.();
  stopCaptureStreams(engineState.capture);
  engineState = null;
}

function combineCaptureWarnings(capture: CaptureResult): string | null {
  const warnings = [capture.micWarning, capture.tabAudioWarning].filter(
    (warning): warning is string => Boolean(warning),
  );

  return warnings.length > 0 ? warnings.join(' ') : null;
}

export async function startRecording(payload: StartRecordingPayload): Promise<void> {
  if (engineState) {
    throw new Error('Recording already in progress');
  }

  const codec = detectCodecSupport();
  if (!codec.isSupported) {
    throw new Error(ErrorMessages.CODEC_NOT_SUPPORTED);
  }

  sendToBackground({ type: ExtensionMessageType.CAPTURE_PICKER_OPENING });

  const capture = await startCapture({
    captureType: payload.captureType,
    enableMic: payload.enableMic,
  });

  validateDisplayStream(capture.displayStream);
  const streamGuard = createStreamEndedGuard(capture.displayStream);
  let actualCaptureType: CaptureType = payload.captureType;

  try {
    streamGuard.assertActive();

    actualCaptureType = inferCaptureTypeFromStream(capture.displayStream);
    const { stream: mixedStream, dispose: mixerDispose } = mixAudioStreams(
      capture.displayStream,
      capture.micStream,
    );

    const recorder = createRecorder(mixedStream, {
      videoBitrate: payload.videoBitrate,
      audioBitrate: payload.audioBitrate,
    });

    streamGuard.assertActive();

    const activeEngine: EngineState = {
      capture,
      mixerDispose,
      recorder,
      startedAt: Date.now(),
      pausedAt: null,
      totalPausedMs: 0,
      captureType: actualCaptureType,
      title: createDefaultTitle('Recording'),
    };
    engineState = activeEngine;

    recorder.start();

    sendToBackground({
      type: ExtensionMessageType.RECORDING_STARTED,
      payload: {
        captureType: actualCaptureType,
        title: activeEngine.title,
        startedAt: activeEngine.startedAt,
        warning: combineCaptureWarnings(capture),
      },
    });
  } finally {
    streamGuard.dispose();
  }
}

export function pauseRecording(): void {
  if (!engineState?.recorder) return;

  engineState.recorder.pause();
  engineState.pausedAt = Date.now();

  sendToBackground({
    type: ExtensionMessageType.RECORDING_PAUSED,
    payload: { elapsedSeconds: getElapsedSeconds() },
  });
}

export function resumeRecording(): void {
  if (!engineState?.recorder || engineState.pausedAt === null) return;

  engineState.totalPausedMs += Date.now() - engineState.pausedAt;
  engineState.pausedAt = null;
  engineState.recorder.resume();

  sendToBackground({
    type: ExtensionMessageType.RECORDING_RESUMED,
    payload: { elapsedSeconds: getElapsedSeconds() },
  });
}

async function sendBlobToBackground(
  blob: Blob,
  metadata: RecordingDataChunkPayload['metadata'],
): Promise<void> {
  if (blob.size === 0) {
    throw new Error(ErrorMessages.INVALID_RECORDING_DATA);
  }

  traceOffscreen('offscreen.blob_ready', `${blob.size} bytes`);

  const fullBuffer = await blob.arrayBuffer();

  if (fullBuffer.byteLength <= SINGLE_MESSAGE_BYTE_LIMIT) {
    traceOffscreen('offscreen.send_single', `${fullBuffer.byteLength} bytes`);

    const payload: RecordingDataChunkPayload = {
      chunkIndex: 0,
      totalChunks: 1,
      data: encodeTransferChunkData(fullBuffer),
      isLast: true,
      metadata,
    };

    await sendToBackgroundWithAck({
      type: ExtensionMessageType.RECORDING_DATA_CHUNK,
      payload,
    });
    traceOffscreen('offscreen.chunk_sent', '1/1');
    await sendToBackgroundWithAck({
      type: ExtensionMessageType.RECORDING_DATA_COMPLETE,
      payload: metadata,
    });
    traceOffscreen('offscreen.complete_sent');
    return;
  }

  const buffers = await blobToArrayBuffers(blob, CHUNK_SIZE_BYTES);
  if (buffers.length === 0) {
    throw new Error(ErrorMessages.INVALID_RECORDING_DATA);
  }

  const totalChunks = buffers.length;
  traceOffscreen('offscreen.send_chunked', `${totalChunks} chunks`);

  for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex += 1) {
    const source = buffers[chunkIndex];
    if (!source) {
      throw new Error(ErrorMessages.INVALID_RECORDING_DATA);
    }

    const payload: RecordingDataChunkPayload = {
      chunkIndex,
      totalChunks,
      data: encodeTransferChunkData(source),
      isLast: chunkIndex === totalChunks - 1,
      metadata,
    };

    await sendToBackgroundWithAck({
      type: ExtensionMessageType.RECORDING_DATA_CHUNK,
      payload,
    });
    traceOffscreen('offscreen.chunk_sent', `${chunkIndex + 1}/${totalChunks}`);
  }

  await sendToBackgroundWithAck({
    type: ExtensionMessageType.RECORDING_DATA_COMPLETE,
    payload: metadata,
  });
  traceOffscreen('offscreen.complete_sent');
}

export async function stopRecording(): Promise<void> {
  if (!engineState?.recorder) {
    traceOffscreen('offscreen.stop_skipped', 'no active recorder');
    return;
  }

  traceOffscreen('offscreen.stop_begin');

  const { recorder, captureType, title } = engineState;
  const blob = await recorder.stop();
  const duration = getElapsedSeconds();
  const mimeType = blob.type || detectCodecSupport().preferredSettings.mimeType;

  traceOffscreen('offscreen.recorder_stopped', `${blob.size} bytes, ${duration}s`);

  cleanup();

  await sendBlobToBackground(blob, { duration, captureType, title, mimeType });
}

export function handleOffscreenMessage(message: ExtensionMessage): void {
  switch (message.type) {
    case ExtensionMessageType.START_RECORDING:
      void startRecording(message.payload as StartRecordingPayload).catch((error: unknown) => {
        cleanup();
        sendToBackground({
          type: ExtensionMessageType.RECORDING_ERROR,
          payload: {
            error: error instanceof Error ? error.message : 'Unknown error',
          },
        });
      });
      break;
    case ExtensionMessageType.PAUSE_RECORDING:
      pauseRecording();
      break;
    case ExtensionMessageType.RESUME_RECORDING:
      resumeRecording();
      break;
    case ExtensionMessageType.STOP_RECORDING:
      void stopRecording().catch((error: unknown) => {
        cleanup();
        sendToBackground({
          type: ExtensionMessageType.RECORDING_ERROR,
          payload: {
            error: error instanceof Error ? error.message : 'Unknown error',
          },
        });
      });
      break;
    default:
      break;
  }
}

export function initRecordingEngine(): void {
  sendToBackground({ type: ExtensionMessageType.OFFSCREEN_READY });
}
