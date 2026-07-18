import {
  ExtensionBridgeMessageType,
  ErrorMessages,
  WEB_IMPORT_PORT_NAME,
} from '@padivu/shared';
import { getPendingTransfer } from '@/background/pendingTransferStore';
import type { TransferMetadata } from '@/background/pendingTransferStore';
import { cloneArrayBuffer, encodeTransferChunkData } from '@/utils/chunkUtils';

interface ExternalPortMessage {
  type: string;
  chunkIndex?: number;
}

function pushChunksOverExternalPort(
  port: chrome.runtime.Port,
  chunks: ArrayBuffer[],
  metadata: TransferMetadata,
  mimeType: string,
  onProgress: (progress: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    let chunkIndex = 0;
    let settled = false;

    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      try {
        port.disconnect();
      } catch {
        // ignore
      }
      if (error) reject(error);
      else resolve();
    };

    const sendNextChunk = () => {
      const source = chunks[chunkIndex];
      if (!source) return;

      port.postMessage({
        type: ExtensionBridgeMessageType.TRANSFER_CHUNK,
        chunkIndex,
        data: encodeTransferChunkData(cloneArrayBuffer(source)),
        isLast: chunkIndex === chunks.length - 1,
      });

      const ratio = (chunkIndex + 1) / chunks.length;
      onProgress(Math.round(ratio * 100));
    };

    port.onMessage.addListener((message: ExternalPortMessage) => {
      if (message.type === ExtensionBridgeMessageType.TRANSFER_ACK) {
        chunkIndex += 1;
        if (chunkIndex < chunks.length) {
          sendNextChunk();
          return;
        }

        port.postMessage({ type: ExtensionBridgeMessageType.TRANSFER_COMPLETE });
        onProgress(100);
        finish();
      }
    });

    port.onDisconnect.addListener(() => {
      if (!settled) {
        finish(new Error(ErrorMessages.TRANSFER_INTERRUPTED));
      }
    });

    port.postMessage({
      type: ExtensionBridgeMessageType.TRANSFER_METADATA,
      metadata,
      totalChunks: chunks.length,
      mimeType,
    });

    sendNextChunk();
  });
}

export function initExternalTransferBridge(): void {
  chrome.runtime.onConnectExternal.addListener((port) => {
    if (port.name !== WEB_IMPORT_PORT_NAME) return;

    port.onMessage.addListener((message: ExternalPortMessage) => {
      if (message.type !== ExtensionBridgeMessageType.REQUEST_TRANSFER) return;

      const pending = getPendingTransfer();
      if (!pending) {
        port.postMessage({ type: ExtensionBridgeMessageType.NO_PENDING_TRANSFER });
        port.disconnect();
        return;
      }

      void pushChunksOverExternalPort(
        port,
        pending.chunks,
        pending.metadata,
        pending.mimeType,
        pending.onProgress,
      ).catch((error: unknown) => {
        port.postMessage({
          type: ExtensionBridgeMessageType.TRANSFER_ERROR,
          error: error instanceof Error ? error.message : ErrorMessages.TRANSFER_FAILED,
        });
        port.disconnect();
      });
    });
  });
}
