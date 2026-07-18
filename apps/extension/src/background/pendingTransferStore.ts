import type { CaptureType } from '@padivu/shared';

export interface TransferMetadata {
  title: string;
  captureType: CaptureType;
  duration: number;
  mimeType: string;
  fileSize: number;
}

export interface PendingTransfer {
  blob: Blob;
  chunks: ArrayBuffer[];
  metadata: TransferMetadata;
  mimeType: string;
  onProgress: (progress: number) => void;
}

let pendingTransfer: PendingTransfer | null = null;

export function setPendingTransfer(entry: PendingTransfer): void {
  pendingTransfer = entry;
}

export function getPendingTransfer(): PendingTransfer | null {
  return pendingTransfer;
}

export function clearPendingTransfer(): void {
  pendingTransfer = null;
}

export function reportPendingTransferProgress(progress: number): void {
  pendingTransfer?.onProgress(progress);
}
