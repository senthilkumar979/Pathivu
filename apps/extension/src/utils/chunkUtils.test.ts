import { describe, expect, it } from 'vitest';
import { blobToArrayBuffers, cloneArrayBuffer, coerceToArrayBuffer, reassembleArrayBuffers } from './chunkUtils';

describe('blobToArrayBuffers', () => {
  it('splits a blob into fixed-size chunks', async () => {
    const data = new Uint8Array([1, 2, 3, 4, 5, 6, 7]);
    const blob = new Blob([data], { type: 'application/octet-stream' });

    const chunks = await blobToArrayBuffers(blob, 3);

    expect(chunks).toHaveLength(3);
    expect(new Uint8Array(chunks[0]!)).toEqual(new Uint8Array([1, 2, 3]));
    expect(new Uint8Array(chunks[1]!)).toEqual(new Uint8Array([4, 5, 6]));
    expect(new Uint8Array(chunks[2]!)).toEqual(new Uint8Array([7]));
  });

  it('returns an empty array for an empty blob', async () => {
    const blob = new Blob([], { type: 'application/octet-stream' });
    expect(await blobToArrayBuffers(blob, 512)).toEqual([]);
  });
});

describe('coerceToArrayBuffer', () => {
  it('copies Uint8Array chunks', () => {
    const source = new Uint8Array([4, 5, 6]);
    const buffer = coerceToArrayBuffer(source);
    expect(new Uint8Array(buffer)).toEqual(source);
  });

  it('copies ArrayBuffer chunks', () => {
    const source = new Uint8Array([7, 8]).buffer;
    const buffer = coerceToArrayBuffer(source);
    expect(new Uint8Array(buffer)).toEqual(new Uint8Array([7, 8]));
  });
});

describe('reassembleArrayBuffers', () => {
  it('reconstructs the original bytes and mime type', async () => {
    const original = new Uint8Array([10, 20, 30, 40]);
    const blob = new Blob([original], { type: 'video/webm' });
    const chunks = await blobToArrayBuffers(blob, 2);
    const reassembled = reassembleArrayBuffers(chunks, 'video/webm');

    expect(reassembled.type).toBe('video/webm');
    expect(new Uint8Array(await reassembled.arrayBuffer())).toEqual(original);
  });
});
