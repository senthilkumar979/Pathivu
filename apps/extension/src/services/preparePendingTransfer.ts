import { ErrorMessages, normalizeVideoMimeType } from '@padivu/shared';
import { CHUNK_SIZE_BYTES } from '@/constants/defaults';
import {
  setPendingTransfer,
  type TransferMetadata,
} from '@/background/pendingTransferStore';
import { blobToArrayBuffers } from '@/utils/chunkUtils';

export async function preparePendingTransfer(
  blob: Blob,
  metadata: TransferMetadata,
  onProgress: (progress: number) => void,
): Promise<void> {
  const chunks = await blobToArrayBuffers(blob, CHUNK_SIZE_BYTES);
  if (chunks.length === 0) {
    throw new Error(ErrorMessages.INVALID_RECORDING_DATA);
  }

  const mimeType = normalizeVideoMimeType(metadata.mimeType || blob.type);
  const transferMetadata: TransferMetadata = {
    ...metadata,
    mimeType,
    fileSize: metadata.fileSize || blob.size,
  };

  setPendingTransfer({
    blob,
    chunks,
    metadata: transferMetadata,
    mimeType,
    onProgress,
  });

  onProgress(12);
}
