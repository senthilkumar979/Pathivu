import { coerceToArrayBuffer } from '@padivu/shared';

export { coerceToArrayBuffer, decodeTransferChunkData, encodeTransferChunkData } from '@padivu/shared';

export async function blobToArrayBuffers(blob: Blob, chunkSize: number): Promise<ArrayBuffer[]> {
  const buffers: ArrayBuffer[] = [];
  let offset = 0;

  while (offset < blob.size) {
    const end = Math.min(offset + chunkSize, blob.size);
    const slice = blob.slice(offset, end);
    buffers.push(await slice.arrayBuffer());
    offset = end;
  }

  return buffers;
}

export function cloneArrayBuffer(buffer: ArrayBuffer): ArrayBuffer {
  return coerceToArrayBuffer(buffer);
}

export function reassembleArrayBuffers(buffers: ArrayBuffer[], mimeType: string): Blob {
  return new Blob(
    buffers.map((buffer) => cloneArrayBuffer(buffer)),
    { type: mimeType },
  );
}
