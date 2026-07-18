import { ErrorMessages } from '@padivu/shared';
import {
  DEFAULT_EXTENSION_SETTINGS,
  OFFSCREEN_DOCUMENT_PATH,
  SETTINGS_STORAGE_KEY,
} from '@/constants/defaults';
import { resetRecordingDataQueue } from '@/background/recordingDataQueue';
import { transferRecording, retryPendingTransferToTab } from '@/services/transferService';
import { clearTransferDebugLog, logTransferStep } from '@/utils/transferDebug';
import { clearPendingTransfer } from '@/background/pendingTransferStore';
import {
  clearTransferAlarm,
  executeTransferFallback,
} from '@/background/transferAlarm';
import { startTransferKeepalive } from '@/utils/transferKeepalive';
import { cloneArrayBuffer, reassembleArrayBuffers } from '@/utils/chunkUtils';
import type {
  ExtensionMessage,
  ExtensionPersistedState,
  ExtensionSettings,
  RecordingSessionInfo,
  StartRecordingPayload,
} from '@/types/extension';
import { ExtensionMessageType, SESSION_STORAGE_KEY } from '@/types/extension';

const OFFSCREEN_REASONS: chrome.offscreen.Reason[] = [
  chrome.offscreen.Reason.USER_MEDIA,
  chrome.offscreen.Reason.DISPLAY_MEDIA,
  chrome.offscreen.Reason.AUDIO_PLAYBACK,
];

const OFFSCREEN_READY_TIMEOUT_MS = 10_000;
const STARTING_TIMEOUT_MS = 60_000;
const STOPPING_TIMEOUT_MS = 45_000;

let timerInterval: ReturnType<typeof setInterval> | null = null;
let startingTimeout: ReturnType<typeof setTimeout> | null = null;
let stoppingTimeout: ReturnType<typeof setTimeout> | null = null;
let transferAbortController: AbortController | null = null;
let stopTransferKeepalive: (() => void) | null = null;
let isOffscreenReady = false;
let offscreenReadyWaiters: ((ready: boolean) => void)[] = [];

function resetOffscreenReady(): void {
  isOffscreenReady = false;
}

function markOffscreenReady(): void {
  isOffscreenReady = true;
  for (const resolve of offscreenReadyWaiters) {
    resolve(true);
  }
  offscreenReadyWaiters = [];
}

async function waitForOffscreenReady(): Promise<void> {
  if (isOffscreenReady) return;

  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => {
      offscreenReadyWaiters = offscreenReadyWaiters.filter((waiter) => waiter !== onReady);
      reject(new Error(ErrorMessages.CAPTURE_TIMEOUT));
    }, OFFSCREEN_READY_TIMEOUT_MS);

    const onReady = (ready: boolean) => {
      clearTimeout(timeout);
      if (ready) {
        resolve();
        return;
      }
      reject(new Error(ErrorMessages.OFFSCREEN_UNAVAILABLE));
    };

    offscreenReadyWaiters.push(onReady);
  });
}

interface RecordingDataBuffer {
  chunks: Map<number, ArrayBuffer>;
  totalChunks: number;
  metadata: {
    duration: number;
    captureType: RecordingSessionInfo['captureType'];
    title: string;
    mimeType: string;
  } | null;
}

const recordingDataBuffer: RecordingDataBuffer = {
  chunks: new Map(),
  totalChunks: 0,
  metadata: null,
};

let isFinalizingRecording = false;

function resetRecordingDataBuffer(): void {
  recordingDataBuffer.chunks.clear();
  recordingDataBuffer.totalChunks = 0;
  recordingDataBuffer.metadata = null;
}

const defaultState: ExtensionPersistedState = {
  state: 'idle',
  session: null,
  error: null,
  warning: null,
  transferProgress: 0,
  transferStartedAt: null,
  transferStep: null,
};

let currentState: ExtensionPersistedState = { ...defaultState };

async function getSettings(): Promise<ExtensionSettings> {
  const result = await chrome.storage.local.get(SETTINGS_STORAGE_KEY);
  const stored = result[SETTINGS_STORAGE_KEY] as ExtensionSettings | undefined;
  return { ...DEFAULT_EXTENSION_SETTINGS, ...stored };
}

async function persistState(): Promise<void> {
  await chrome.storage.session.set({ [SESSION_STORAGE_KEY]: currentState });
  broadcastState();
}

function broadcastState(): void {
  void chrome.runtime.sendMessage({
    type: ExtensionMessageType.STATE_UPDATE,
    payload: currentState,
  } satisfies ExtensionMessage);
}

function setState(partial: Partial<ExtensionPersistedState>): void {
  currentState = { ...currentState, ...partial };
  void persistState();
}

function clearTimer(): void {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function clearStoppingTimeout(): void {
  if (stoppingTimeout) {
    clearTimeout(stoppingTimeout);
    stoppingTimeout = null;
  }
}

function traceTransfer(step: string, detail?: string): void {
  void logTransferStep(step, detail);
  setState({
    transferStep: detail ? `${step} — ${detail}` : step,
  });
}

function armStoppingTimeout(): void {
  clearStoppingTimeout();
  stoppingTimeout = setTimeout(() => {
    if (currentState.state !== 'stopping' && currentState.state !== 'transferring') return;
    if (currentState.transferProgress > 9) return;

    failRecordingAssembly(
      `Transfer stalled at ${currentState.transferProgress}% (last step: ${currentState.transferStep ?? 'unknown'}). Reload the extension and try again.`,
    );
  }, STOPPING_TIMEOUT_MS);
}
function clearStartingTimeout(): void {
  if (startingTimeout) {
    clearTimeout(startingTimeout);
    startingTimeout = null;
  }
}

function armStartingTimeout(): void {
  clearStartingTimeout();
  startingTimeout = setTimeout(() => {
    if (currentState.state !== 'starting' && currentState.state !== 'waiting_for_picker') {
      return;
    }

    clearTimer();
    setState({
      state: 'error',
      error: ErrorMessages.CAPTURE_TIMEOUT,
      warning: null,
      session: null,
    });
    void closeOffscreenDocument();
  }, STARTING_TIMEOUT_MS);
}

function startElapsedTimer(): void {
  clearTimer();
  timerInterval = setInterval(() => {
    if (!currentState.session || currentState.state !== 'recording') return;

    const elapsedSeconds = Math.floor((Date.now() - currentState.session.startedAt) / 1000);
    setState({
      session: { ...currentState.session, elapsedSeconds },
    });
  }, 1000);
}

export async function hasOffscreenDocument(): Promise<boolean> {
  const contexts = await chrome.runtime.getContexts({
    contextTypes: [chrome.runtime.ContextType.OFFSCREEN_DOCUMENT],
  });
  return Boolean(contexts[0]);
}

export async function createOffscreenDocument(): Promise<void> {
  if (await hasOffscreenDocument()) return;

  resetOffscreenReady();
  await chrome.offscreen.createDocument({
    url: OFFSCREEN_DOCUMENT_PATH,
    reasons: OFFSCREEN_REASONS,
    justification: 'Capture and record screen and microphone audio',
  });
}

export async function closeOffscreenDocument(): Promise<void> {
  if (!(await hasOffscreenDocument())) return;
  await chrome.offscreen.closeDocument();
  resetOffscreenReady();
}

export function handleOffscreenReady(): void {
  markOffscreenReady();
}

export async function sendToOffscreen(message: ExtensionMessage): Promise<void> {
  const hasDoc = await hasOffscreenDocument();
  const isActiveSession =
    currentState.state === 'recording' ||
    currentState.state === 'paused' ||
    currentState.state === 'stopping' ||
    currentState.state === 'transferring';

  if (hasDoc && !isOffscreenReady) {
    if (isActiveSession) {
      traceTransfer('offscreen.reuse', 'service worker restarted; keeping offscreen document');
      markOffscreenReady();
    } else {
      await closeOffscreenDocument();
    }
  }

  await createOffscreenDocument();
  await waitForOffscreenReady();

  try {
    traceTransfer('offscreen.send', message.type);
    await chrome.runtime.sendMessage(message);
  } catch {
    throw new Error(ErrorMessages.OFFSCREEN_UNAVAILABLE);
  }
}

export function getCurrentState(): ExtensionPersistedState {
  return currentState;
}

export async function restoreState(): Promise<void> {
  const result = await chrome.storage.session.get(SESSION_STORAGE_KEY);
  const stored = result[SESSION_STORAGE_KEY] as ExtensionPersistedState | undefined;
  if (!stored) return;

  currentState = stored;

  if (stored.state === 'transferring') {
    setState({
      state: 'idle',
      session: null,
      error: null,
      warning: ErrorMessages.TRANSFER_INTERRUPTED,
      transferProgress: 0,
      transferStartedAt: null,
    });
  }
}

export async function handleStartRecording(
  options?: boolean | { enableMic?: boolean; captureType?: ExtensionSettings['captureType'] },
): Promise<void> {
  if (currentState.state !== 'idle' && currentState.state !== 'error') {
    return;
  }

  const settings = await getSettings();

  setState({
    state: 'starting',
    error: null,
    transferProgress: 0,
    transferStartedAt: null,
    warning: null,
    session: null,
  });
  armStartingTimeout();

  const enableMic =
    typeof options === 'boolean' ? options : (options?.enableMic ?? settings.enableMic);
  const captureType =
    typeof options === 'object' ? (options.captureType ?? settings.captureType) : settings.captureType;

  const payload: StartRecordingPayload = {
    enableMic,
    captureType,
    videoBitrate: settings.videoBitrate,
    audioBitrate: settings.audioBitrate,
  };

  try {
    await sendToOffscreen({ type: ExtensionMessageType.START_RECORDING, payload });
  } catch (error) {
    clearStartingTimeout();
    clearTimer();
    setState({
      state: 'error',
      error: error instanceof Error ? error.message : ErrorMessages.CAPTURE_FAILED,
      warning: null,
      session: null,
    });
    await closeOffscreenDocument();
  }
}

export async function handleStopRecording(): Promise<void> {
  if (currentState.state !== 'recording' && currentState.state !== 'paused') return;

  void clearTransferDebugLog();
  resetRecordingDataBuffer();
  resetRecordingDataQueue();
  isFinalizingRecording = false;
  stopTransferKeepalive?.();
  stopTransferKeepalive = startTransferKeepalive();

  traceTransfer('stop.requested');
  setState({
    state: 'stopping',
    transferProgress: 1,
    transferStartedAt: Date.now(),
  });
  clearTimer();
  armStoppingTimeout();

  await sendToOffscreen({ type: ExtensionMessageType.STOP_RECORDING });
  traceTransfer('stop.sent_to_offscreen');
}

export async function handlePauseRecording(): Promise<void> {
  if (currentState.state !== 'recording') return;
  setState({ state: 'paused' });
  clearTimer();
  await sendToOffscreen({ type: ExtensionMessageType.PAUSE_RECORDING });
}

export async function handleResumeRecording(): Promise<void> {
  if (currentState.state !== 'paused') return;
  setState({ state: 'recording' });
  startElapsedTimer();
  await sendToOffscreen({ type: ExtensionMessageType.RESUME_RECORDING });
}

export function handleCapturePickerOpening(): void {
  if (currentState.state !== 'starting' && currentState.state !== 'waiting_for_picker') {
    return;
  }

  setState({ state: 'waiting_for_picker' });
}

export async function handleCancelStart(): Promise<void> {
  if (currentState.state !== 'starting' && currentState.state !== 'waiting_for_picker') {
    return;
  }

  clearStartingTimeout();
  clearTimer();
  resetRecordingDataBuffer();
  setState({ ...defaultState });
  await closeOffscreenDocument();
}

export function handleRecordingStarted(payload: {
  captureType: RecordingSessionInfo['captureType'];
  title: string;
  startedAt: number;
  warning?: string | null;
}): void {
  clearStartingTimeout();
  setState({
    state: 'recording',
    warning: payload.warning ?? null,
    session: {
      startedAt: payload.startedAt,
      elapsedSeconds: 0,
      captureType: payload.captureType,
      title: payload.title,
    },
  });
  startElapsedTimer();
}

export async function handleRecordingStopped(payload: {
  blob: Blob;
  duration: number;
  captureType: RecordingSessionInfo['captureType'];
  title: string;
  mimeType: string;
}): Promise<void> {
  transferAbortController?.abort();
  transferAbortController = new AbortController();
  const { signal } = transferAbortController;

  stopTransferKeepalive?.();
  stopTransferKeepalive = startTransferKeepalive();

  setState({
    state: 'transferring',
    transferProgress: Math.max(currentState.transferProgress, 10),
    transferStartedAt: Date.now(),
  });
  traceTransfer('transfer.start', `${payload.blob.size} bytes`);
  clearTimer();

  const settings = await getSettings();

  try {
    const result = await transferRecording(
      payload.blob,
      settings.webAppUrl,
      {
        title: payload.title,
        captureType: payload.captureType,
        duration: payload.duration,
        mimeType: payload.mimeType,
        fileSize: payload.blob.size,
      },
      (progress) => {
        if (signal.aborted) return;
        setState({ transferProgress: progress });
      },
      { signal },
    );

    if (signal.aborted) return;

    setState({
      state: 'idle',
      session: null,
      error: result.success ? null : (result.error ?? ErrorMessages.TRANSFER_FAILED),
      warning: result.method === 'download' ? (result.error ?? null) : null,
      transferProgress: 100,
      transferStartedAt: null,
    });
  } catch (error) {
    if (signal.aborted) return;

    setState({
      state: 'idle',
      session: null,
      error: error instanceof Error ? error.message : ErrorMessages.TRANSFER_FAILED,
      warning: null,
      transferProgress: 0,
      transferStartedAt: null,
    });
  } finally {
    transferAbortController = null;
    stopTransferKeepalive?.();
    stopTransferKeepalive = null;
    await closeOffscreenDocument();
  }
}

export function setIdleAfterTransferFallback(warning: string): void {
  transferAbortController?.abort();
  transferAbortController = null;
  stopTransferKeepalive?.();
  stopTransferKeepalive = null;

  setState({
    state: 'idle',
    session: null,
    error: null,
    warning,
    transferProgress: 100,
    transferStartedAt: null,
  });
}

export async function handleCancelTransfer(): Promise<void> {
  if (currentState.state !== 'transferring' && currentState.state !== 'stopping') return;

  transferAbortController?.abort();
  transferAbortController = null;
  stopTransferKeepalive?.();
  stopTransferKeepalive = null;

  await clearTransferAlarm();
  const downloaded = await executeTransferFallback();
  if (!downloaded) {
    clearPendingTransfer();
  }

  setState({
    state: 'idle',
    session: null,
    error: null,
    warning: downloaded
      ? ErrorMessages.TRANSFER_INTERRUPTED
      : ErrorMessages.TRANSFER_FAILED,
    transferProgress: downloaded ? 100 : 0,
    transferStartedAt: null,
  });
}

export function handleRecordingError(error: string): void {
  clearStartingTimeout();
  clearTimer();
  setState({
    state: 'error',
    error,
    warning: null,
    session: null,
  });
  void closeOffscreenDocument();
}

export function handleRecordingPaused(elapsedSeconds: number): void {
  if (!currentState.session) return;
  setState({
    state: 'paused',
    session: { ...currentState.session, elapsedSeconds },
  });
}

export function handleRecordingResumed(elapsedSeconds: number): void {
  if (!currentState.session) return;
  setState({
    state: 'recording',
    session: { ...currentState.session, elapsedSeconds },
  });
  startElapsedTimer();
}

export function resetToIdle(): void {
  clearStartingTimeout();
  clearTimer();
  resetRecordingDataBuffer();
  resetRecordingDataQueue();
  isFinalizingRecording = false;
  setState({ ...defaultState });
}

function failRecordingAssembly(error: string): void {
  clearStoppingTimeout();
  stopTransferKeepalive?.();
  stopTransferKeepalive = null;
  resetRecordingDataBuffer();
  resetRecordingDataQueue();
  isFinalizingRecording = false;

  void logTransferStep('assembly.failed', error);

  setState({
    state: 'error',
    session: null,
    error,
    warning: null,
    transferProgress: 0,
    transferStartedAt: null,
    transferStep: null,
  });
  void closeOffscreenDocument();
}

export function handleTransferTrace(payload: { step: string; detail?: string }): void {
  traceTransfer(payload.step, payload.detail);

  if (
    payload.step === 'offscreen.complete_sent' &&
    currentState.transferProgress <= 1 &&
    recordingDataBuffer.chunks.size === 0
  ) {
    failRecordingAssembly(
      'Recording data was not assembled in the background. Reload the extension and try again.',
    );
  }
}

export async function handleImportPageReady(tabId?: number): Promise<void> {
  if (!tabId) return;
  if (currentState.state !== 'transferring' && currentState.state !== 'stopping') return;

  await retryPendingTransferToTab(tabId);
}

export function handleRecordingDataChunk(payload: {
  chunkIndex: number;
  totalChunks: number;
  data: ArrayBuffer | ArrayBufferView | string;
  isLast: boolean;
  metadata: {
    duration: number;
    captureType: RecordingSessionInfo['captureType'];
    title: string;
    mimeType: string;
  };
}): void {
  recordingDataBuffer.totalChunks = payload.totalChunks;
  recordingDataBuffer.metadata = payload.metadata;
  const chunkBuffer = cloneArrayBuffer(payload.data);
  recordingDataBuffer.chunks.set(payload.chunkIndex, chunkBuffer);

  traceTransfer(
    'assembly.chunk',
    `${payload.chunkIndex + 1}/${payload.totalChunks} (${chunkBuffer.byteLength} bytes)`,
  );

  if (currentState.state === 'stopping' || currentState.state === 'transferring') {
    const received = recordingDataBuffer.chunks.size;
    const receiveProgress = Math.min(
      9,
      Math.max(1, Math.round((received / payload.totalChunks) * 9)),
    );
    setState({ state: 'transferring', transferProgress: receiveProgress });
  }

  if (payload.isLast && recordingDataBuffer.chunks.size === payload.totalChunks) {
    void finalizeRecordingFromBuffer();
  }
}

export function handleRecordingDataComplete(): void {
  if (
    recordingDataBuffer.metadata &&
    recordingDataBuffer.chunks.size === recordingDataBuffer.totalChunks
  ) {
    void finalizeRecordingFromBuffer();
    return;
  }

  void logTransferStep(
    'assembly.complete_pending',
    `${recordingDataBuffer.chunks.size}/${recordingDataBuffer.totalChunks} chunks`,
  );
}

async function finalizeRecordingFromBuffer(): Promise<void> {
  if (!recordingDataBuffer.metadata || isFinalizingRecording) return;

  isFinalizingRecording = true;

  const buffers: ArrayBuffer[] = [];
  for (let i = 0; i < recordingDataBuffer.totalChunks; i += 1) {
    const chunk = recordingDataBuffer.chunks.get(i);
    if (!chunk) {
      failRecordingAssembly(ErrorMessages.INVALID_RECORDING_DATA);
      return;
    }
    buffers.push(chunk);
  }

  const totalBytes = buffers.reduce((sum, buffer) => sum + buffer.byteLength, 0);
  if (totalBytes === 0) {
    failRecordingAssembly(ErrorMessages.INVALID_RECORDING_DATA);
    return;
  }

  const { metadata } = recordingDataBuffer;
  resetRecordingDataBuffer();

  try {
    const blob = reassembleArrayBuffers(buffers, 'video/webm');
    if (blob.size === 0) {
      failRecordingAssembly(ErrorMessages.INVALID_RECORDING_DATA);
      return;
    }

    setState({ state: 'transferring', transferProgress: 10 });
    clearStoppingTimeout();
    traceTransfer('assembly.complete', `${blob.size} bytes`);
    await handleRecordingStopped({ ...metadata, blob, mimeType: 'video/webm' });
  } catch (error) {
    failRecordingAssembly(
      error instanceof Error ? error.message : ErrorMessages.TRANSFER_FAILED,
    );
  } finally {
    isFinalizingRecording = false;
  }
}
