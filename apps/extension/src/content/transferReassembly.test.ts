import { describe, expect, it } from 'vitest';
import {
  applyTransferChunk,
  createTransferReassemblyState,
  reassembleTransferBlob,
  resetTransferReassemblyState,
} from './transferReassembly';

const metadata = {
  title: 'Test Recording',
  captureType: 'tab' as const,
  duration: 42,
  mimeType: 'video/webm',
  fileSize: 5,
};

function makeChunk(bytes: number[]): ArrayBuffer {
  return new Uint8Array(bytes).buffer;
}

describe('transfer reassembly', () => {
  it('reassembles chunks in order', () => {
    const state = createTransferReassemblyState();

    applyTransferChunk(state, {
      transferId: 't-1',
      chunkIndex: 0,
      totalChunks: 2,
      data: makeChunk([1, 2, 3]),
      isLast: false,
      metadata,
    });

    const { isComplete } = applyTransferChunk(state, {
      transferId: 't-1',
      chunkIndex: 1,
      totalChunks: 2,
      data: makeChunk([4, 5]),
      isLast: true,
      metadata,
    });

    expect(isComplete).toBe(true);

    const blob = reassembleTransferBlob(state);
    expect(blob).not.toBeNull();
    expect(blob?.type).toBe('video/webm');
  });

  it('returns null when chunks are missing', () => {
    const state = createTransferReassemblyState();
    state.totalChunks = 2;
    state.metadata = { ...metadata, fileSize: 4 };
    state.chunks.set(0, makeChunk([1]));

    expect(reassembleTransferBlob(state)).toBeNull();
  });

  it('returns null when reassembled size does not match metadata', () => {
    const state = createTransferReassemblyState();

    applyTransferChunk(state, {
      transferId: 't-size',
      chunkIndex: 0,
      totalChunks: 1,
      data: makeChunk([1, 2, 3]),
      isLast: true,
      metadata: { ...metadata, fileSize: 99 },
    });

    expect(reassembleTransferBlob(state)).toBeNull();
  });

  it('resets state when transfer id changes', () => {
    const state = createTransferReassemblyState();

    applyTransferChunk(state, {
      transferId: 't-1',
      chunkIndex: 0,
      totalChunks: 2,
      data: makeChunk([1]),
      isLast: false,
      metadata,
    });

    applyTransferChunk(state, {
      transferId: 't-2',
      chunkIndex: 0,
      totalChunks: 1,
      data: makeChunk([9]),
      isLast: true,
      metadata,
    });

    expect(state.chunks.size).toBe(1);
    expect(state.transferId).toBe('t-2');
  });

  it('clears state via reset', () => {
    const state = createTransferReassemblyState();
    state.chunks.set(0, makeChunk([1]));
    state.totalChunks = 1;
    state.metadata = metadata;
    state.transferId = 't-1';

    resetTransferReassemblyState(state);

    expect(state.chunks.size).toBe(0);
    expect(state.metadata).toBeNull();
    expect(state.transferId).toBeNull();
  });

  it('reassembles chunks received out of order', () => {
    const state = createTransferReassemblyState();
    const outOfOrderMetadata = { ...metadata, fileSize: 3 };

    applyTransferChunk(state, {
      transferId: 't-3',
      chunkIndex: 2,
      totalChunks: 3,
      data: makeChunk([3]),
      isLast: false,
      metadata: outOfOrderMetadata,
    });

    applyTransferChunk(state, {
      transferId: 't-3',
      chunkIndex: 0,
      totalChunks: 3,
      data: makeChunk([1]),
      isLast: false,
      metadata: outOfOrderMetadata,
    });

    const { isComplete } = applyTransferChunk(state, {
      transferId: 't-3',
      chunkIndex: 1,
      totalChunks: 3,
      data: makeChunk([2]),
      isLast: true,
      metadata: outOfOrderMetadata,
    });

    expect(isComplete).toBe(true);
    expect(reassembleTransferBlob(state)).not.toBeNull();
  });

  it('reassembles base64-encoded chunks from port messages', () => {
    const state = createTransferReassemblyState();
    const encoded = btoa(String.fromCharCode(1, 2, 3, 4, 5));

    applyTransferChunk(state, {
      transferId: 't-base64',
      chunkIndex: 0,
      totalChunks: 1,
      data: encoded,
      isLast: true,
      metadata,
    });

    const blob = reassembleTransferBlob(state);
    expect(blob).not.toBeNull();
    expect(blob?.size).toBe(5);
  });
});
