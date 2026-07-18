import type { CaptureType } from '@padivu/shared';

export type ExtensionState =
  | 'idle'
  | 'starting'
  | 'waiting_for_picker'
  | 'recording'
  | 'paused'
  | 'stopping'
  | 'transferring'
  | 'error';

export interface ExtensionSettings {
  webAppUrl: string;
  videoBitrate: number;
  audioBitrate: number;
  captureType: CaptureType;
  enableMic: boolean;
}

export interface RecordingSessionInfo {
  startedAt: number;
  elapsedSeconds: number;
  captureType: CaptureType;
  title: string;
}

export interface ExtensionPersistedState {
  state: ExtensionState;
  session: RecordingSessionInfo | null;
  error: string | null;
  warning: string | null;
  transferProgress: number;
  transferStartedAt: number | null;
  transferStep: string | null;
}

export const ExtensionMessageType = {
  GET_STATE: 'GET_STATE',
  STATE_UPDATE: 'STATE_UPDATE',
  START_RECORDING: 'START_RECORDING',
  STOP_RECORDING: 'STOP_RECORDING',
  PAUSE_RECORDING: 'PAUSE_RECORDING',
  RESUME_RECORDING: 'RESUME_RECORDING',
  RECORDING_STARTED: 'RECORDING_STARTED',
  RECORDING_PAUSED: 'RECORDING_PAUSED',
  RECORDING_RESUMED: 'RECORDING_RESUMED',
  RECORDING_STOPPED: 'RECORDING_STOPPED',
  RECORDING_ERROR: 'RECORDING_ERROR',
  TRANSFER_PROGRESS: 'TRANSFER_PROGRESS',
  TRANSFER_COMPLETE: 'TRANSFER_COMPLETE',
  OFFSCREEN_READY: 'OFFSCREEN_READY',
  CAPTURE_PICKER_OPENING: 'CAPTURE_PICKER_OPENING',
  CANCEL_START: 'CANCEL_START',
  RECORDING_DATA_CHUNK: 'RECORDING_DATA_CHUNK',
  RECORDING_DATA_COMPLETE: 'RECORDING_DATA_COMPLETE',
  RESET_STATE: 'RESET_STATE',
  CANCEL_TRANSFER: 'CANCEL_TRANSFER',
  IMPORT_PAGE_READY: 'IMPORT_PAGE_READY',
  TRANSFER_TRACE: 'TRANSFER_TRACE',
} as const;

export type ExtensionMessageTypeValue =
  (typeof ExtensionMessageType)[keyof typeof ExtensionMessageType];

export interface ExtensionMessage<T = unknown> {
  type: ExtensionMessageTypeValue;
  payload?: T;
}

export interface StartRecordingPayload {
  enableMic: boolean;
  captureType: CaptureType;
  videoBitrate: number;
  audioBitrate: number;
}

export interface RecordingStoppedPayload {
  duration: number;
  captureType: CaptureType;
  title: string;
  mimeType: string;
}

export interface RecordingDataChunkPayload {
  chunkIndex: number;
  totalChunks: number;
  data: ArrayBuffer | ArrayBufferView | string;
  isLast: boolean;
  metadata: RecordingStoppedPayload;
}

export interface TransferChunkPayload {
  transferId: string;
  chunkIndex: number;
  totalChunks: number;
  data: ArrayBuffer | ArrayBufferView | string;
  isLast: boolean;
  metadata: {
    title: string;
    captureType: CaptureType;
    duration: number;
    mimeType: string;
    fileSize: number;
  };
}

export const CONTENT_PORT_NAME = 'padivu-transfer';
export const SESSION_STORAGE_KEY = 'padivu-extension-state';
