import { describe, expect, it } from 'vitest';
import {
  coerceToArrayBuffer,
  decodeTransferChunkData,
  encodeTransferChunkData,
} from './transferChunkData.js';

describe('transferChunkData', () => {
  it('round-trips binary data through base64', () => {
    const source = new Uint8Array([0, 1, 2, 255, 128, 64]);
    const encoded = encodeTransferChunkData(source.buffer);
    const decoded = new Uint8Array(decodeTransferChunkData(encoded));

    expect(decoded).toEqual(source);
  });

  it('coerces base64 strings', () => {
    const encoded = encodeTransferChunkData(new Uint8Array([9, 8, 7]).buffer);
    const decoded = new Uint8Array(coerceToArrayBuffer(encoded));

    expect(decoded).toEqual(new Uint8Array([9, 8, 7]));
  });

  it('coerces numeric-key objects from structured clone', () => {
    const decoded = new Uint8Array(coerceToArrayBuffer({ 0: 4, 1: 5, 2: 6 }));
    expect(decoded).toEqual(new Uint8Array([4, 5, 6]));
  });
});
