export function getTotalByteLength(buffers: ArrayBuffer[]): number {
  return buffers.reduce((total, buffer) => total + buffer.byteLength, 0);
}
