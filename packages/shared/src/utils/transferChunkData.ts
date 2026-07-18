const BASE64_CHUNK_SIZE = 0x8000;

function isArrayBufferValue(value: unknown): value is ArrayBuffer {
  if (value instanceof ArrayBuffer) return true;
  return Object.prototype.toString.call(value) === '[object ArrayBuffer]';
}

export function encodeTransferChunkData(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';

  for (let offset = 0; offset < bytes.length; offset += BASE64_CHUNK_SIZE) {
    const slice = bytes.subarray(offset, Math.min(offset + BASE64_CHUNK_SIZE, bytes.length));
    binary += String.fromCharCode(...slice);
  }

  return btoa(binary);
}

export function decodeTransferChunkData(encoded: string): ArrayBuffer {
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes.buffer;
}

export function coerceToArrayBuffer(value: unknown): ArrayBuffer {
  if (value == null) {
    throw new TypeError('Invalid chunk data: missing payload');
  }

  if (typeof value === 'string') {
    return decodeTransferChunkData(value);
  }

  if (isArrayBufferValue(value)) {
    return value.byteLength === 0 ? value : value.slice(0);
  }

  if (ArrayBuffer.isView(value)) {
    const view = value;
    const copy = new Uint8Array(view.byteLength);
    copy.set(new Uint8Array(view.buffer, view.byteOffset, view.byteLength));
    return copy.buffer;
  }

  if (Array.isArray(value)) {
    return new Uint8Array(value).buffer;
  }

  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    const numericKeys = Object.keys(record).filter((key) => /^\d+$/.test(key));

    if (numericKeys.length > 0) {
      const length = Math.max(...numericKeys.map((key) => Number(key))) + 1;
      const bytes = new Uint8Array(length);

      for (const key of numericKeys) {
        const byte = record[key];
        if (typeof byte !== 'number') {
          throw new TypeError('Invalid chunk data: non-numeric byte');
        }
        bytes[Number(key)] = byte;
      }

      return bytes.buffer;
    }
  }

  throw new TypeError(`Invalid chunk data: ${Object.prototype.toString.call(value)}`);
}
