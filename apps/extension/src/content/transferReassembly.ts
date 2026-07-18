import { coerceToArrayBuffer } from '@padivu/shared';

export interface TransferChunkMetadata {
  title: string;
  captureType: 'tab' | 'window' | 'screen';
  duration: number;
  mimeType: string;
  fileSize: number;
}

export interface TransferReassemblyState {
  chunks: Map<number, ArrayBuffer>;
  totalChunks: number;
  metadata: TransferChunkMetadata | null;
  transferId: string | null;
}

export function createTransferReassemblyState(): TransferReassemblyState {
  return {
    chunks: new Map(),
    totalChunks: 0,
    metadata: null,
    transferId: null,
  };
}

export function resetTransferReassemblyState(state: TransferReassemblyState): void {
  state.chunks.clear();
  state.totalChunks = 0;
  state.metadata = null;
  state.transferId = null;
}

export function applyTransferChunk(
  state: TransferReassemblyState,
  payload: {
    transferId: string;
    chunkIndex: number;
    totalChunks: number;
    data: ArrayBuffer | ArrayBufferView | string;
    isLast: boolean;
    metadata: TransferChunkMetadata;
  },
): { isComplete: boolean } {
  if (state.transferId !== payload.transferId) {
    resetTransferReassemblyState(state);
    state.transferId = payload.transferId;
    state.totalChunks = payload.totalChunks;
    state.metadata = payload.metadata;
  }

  state.chunks.set(payload.chunkIndex, coerceToArrayBuffer(payload.data));

  return {
    isComplete: payload.isLast && state.chunks.size === payload.totalChunks,
  };
}

export function reassembleTransferBlob(state: TransferReassemblyState): Blob | null {
  if (!state.metadata || state.chunks.size !== state.totalChunks) {
    return null;
  }

  const buffers: ArrayBuffer[] = [];
  for (let i = 0; i < state.totalChunks; i += 1) {
    const chunk = state.chunks.get(i);
    if (!chunk) return null;
    buffers.push(coerceToArrayBuffer(chunk));
  }

  const totalBytes = buffers.reduce((total, buffer) => total + buffer.byteLength, 0);
  if (totalBytes === 0 || totalBytes !== state.metadata.fileSize) {
    return null;
  }

  return new Blob(buffers, { type: 'video/webm' });
}
