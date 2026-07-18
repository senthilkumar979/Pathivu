export type RecordingStatus =
  | 'idle'
  | 'recording'
  | 'paused'
  | 'processing'
  | 'completed'
  | 'error';

export type CaptureType = 'tab' | 'window' | 'screen';

export interface RecordingSettings {
  width: number;
  height: number;
  videoCodec: string;
  audioCodec: string;
  videoBitrate: number;
  audioBitrate: number;
  mimeType: string;
}

export interface RecordingMetadata {
  id: string;
  title: string;
  status: RecordingStatus;
  captureType: CaptureType;
  settings: RecordingSettings;
  duration: number;
  fileSize: number;
  thumbnail?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Recording extends RecordingMetadata {
  blob: Blob;
}

export interface ChunkPayload {
  recordingId: string;
  chunkIndex: number;
  data: ArrayBuffer;
  isLast: boolean;
  timestamp: number;
}

export interface TransferMessage<T = unknown> {
  action: string;
  payload?: T;
  requestId?: string;
  error?: string;
}
