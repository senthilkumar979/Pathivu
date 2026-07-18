import {
  ImportMessageSource,
  ImportMessageType,
  PADIVU_EXTENSION_ID_GLOBAL,
  PADIVU_EXTENSION_READY_EVENT,
} from '@padivu/shared';
import { getContentScriptBuildId } from '@/constants/contentScriptBuild';
import type { TransferChunkPayload } from '@/types/extension';
import { CONTENT_PORT_NAME, ExtensionMessageType } from '@/types/extension';
import {
  applyTransferChunk,
  createTransferReassemblyState,
  reassembleTransferBlob,
  resetTransferReassemblyState,
} from './transferReassembly';

declare global {
  interface Window {
    __padivuContentScript?: {
      buildId: string;
      cleanup: () => void;
    };
  }
}

const transferState = createTransferReassemblyState();
const PAGE_READY_RETRY_MS = 250;
const PAGE_READY_MAX_ATTEMPTS = 40;

let isPageReady = false;
let pendingImport: {
  blob: Blob;
  metadata: TransferChunkPayload['metadata'];
} | null = null;

function postImportToPage(
  buffer: ArrayBuffer,
  metadata: TransferChunkPayload['metadata'],
): void {
  window.postMessage(
    {
      type: ImportMessageType.PADIVU_IMPORT,
      source: ImportMessageSource.EXTENSION,
      buffer,
      mimeType: 'video/webm',
      byteLength: buffer.byteLength,
      metadata: {
        title: metadata.title,
        captureType: metadata.captureType,
        duration: metadata.duration,
        fileSize: metadata.fileSize,
      },
    },
    window.location.origin,
  );
}

async function deliverImportToPage(blob: Blob, metadata: TransferChunkPayload['metadata']): Promise<void> {
  const buffer = await blob.arrayBuffer();

  if (buffer.byteLength === 0 || buffer.byteLength !== metadata.fileSize) {
    throw new Error('Recording data corrupted during transfer');
  }

  if (isPageReady) {
    postImportToPage(buffer, metadata);
    return;
  }

  pendingImport = { blob, metadata };

  let attempts = 0;
  const retryTimer = window.setInterval(() => {
    attempts += 1;
    if (isPageReady && pendingImport) {
      void pendingImport.blob.arrayBuffer().then((pendingBuffer) => {
        postImportToPage(pendingBuffer, pendingImport!.metadata);
      });
      pendingImport = null;
      window.clearInterval(retryTimer);
      return;
    }

    if (attempts >= PAGE_READY_MAX_ATTEMPTS) {
      window.clearInterval(retryTimer);
      if (pendingImport) {
        void pendingImport.blob.arrayBuffer().then((pendingBuffer) => {
          postImportToPage(pendingBuffer, pendingImport!.metadata);
        });
        pendingImport = null;
      }
    }
  }, PAGE_READY_RETRY_MS);
}

function postTransferProgress(receivedChunks: number, totalChunks: number): void {
  window.postMessage(
    {
      type: ImportMessageType.PADIVU_IMPORT_PROGRESS,
      source: ImportMessageSource.EXTENSION,
      progress: totalChunks > 0 ? Math.round((receivedChunks / totalChunks) * 100) : 0,
      receivedChunks,
      totalChunks,
    },
    window.location.origin,
  );
}

function handlePing(): { type: 'CONTENT_SCRIPT_READY'; buildId: string } {
  return { type: 'CONTENT_SCRIPT_READY', buildId: getContentScriptBuildId() };
}

function publishExtensionBridge(): void {
  (window as unknown as Record<string, string>)[PADIVU_EXTENSION_ID_GLOBAL] = chrome.runtime.id;
  window.dispatchEvent(
    new CustomEvent(PADIVU_EXTENSION_READY_EVENT, {
      detail: { extensionId: chrome.runtime.id },
    }),
  );
}

function notifyBackgroundImportPageReady(): void {
  void chrome.runtime.sendMessage({ type: ExtensionMessageType.IMPORT_PAGE_READY });
}

function registerContentScriptListeners(): () => void {
  publishExtensionBridge();

  const pageReadyHandler = (event: MessageEvent) => {
    if (event.source !== window) return;
    if (event.origin !== window.location.origin) return;

    const data = event.data as { type?: string; source?: string };
    if (
      data.type === ImportMessageType.PADIVU_IMPORT_READY &&
      data.source === ImportMessageSource.WEB
    ) {
      isPageReady = true;
      notifyBackgroundImportPageReady();
      if (pendingImport) {
        void deliverImportToPage(pendingImport.blob, pendingImport.metadata);
        pendingImport = null;
      }
    }
  };

  window.addEventListener('message', pageReadyHandler);

  const runtimeMessageHandler = (
    message: { type?: string },
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response: unknown) => void,
  ) => {
    if (message?.type === 'PING') {
      sendResponse(handlePing());
      return true;
    }
    return false;
  };

  chrome.runtime.onMessage.addListener(runtimeMessageHandler);

  const connectHandler = (port: chrome.runtime.Port) => {
    if (port.name !== CONTENT_PORT_NAME) return;

    const portMessageHandler = (message: { type: string; payload?: TransferChunkPayload }) => {
      if (message.type === 'PING') {
        port.postMessage(handlePing());
        return;
      }

      if (message.type !== 'TRANSFER_CHUNK' || !message.payload) return;

      try {
        const { transferId, chunkIndex, totalChunks, data, isLast, metadata } = message.payload;

        const { isComplete } = applyTransferChunk(transferState, {
          transferId,
          chunkIndex,
          totalChunks,
          data,
          isLast,
          metadata,
        });

        postTransferProgress(transferState.chunks.size, transferState.totalChunks);
        port.postMessage({ type: 'TRANSFER_ACK' });

        if (!isComplete) return;

        const blob = reassembleTransferBlob(transferState);
        if (blob && transferState.metadata) {
          void deliverImportToPage(blob, transferState.metadata)
            .then(() => {
              port.postMessage({ type: 'TRANSFER_COMPLETE' });
            })
            .catch((error: unknown) => {
              port.postMessage({
                type: 'TRANSFER_ERROR',
                error: error instanceof Error ? error.message : 'Failed to deliver recording',
              });
            });
        } else {
          port.postMessage({ type: 'TRANSFER_ERROR', error: 'Failed to reassemble recording' });
        }

        resetTransferReassemblyState(transferState);
      } catch (error: unknown) {
        resetTransferReassemblyState(transferState);
        port.postMessage({
          type: 'TRANSFER_ERROR',
          error: error instanceof Error ? error.message : 'Failed to process transfer chunk',
        });
      }
    };

    port.onMessage.addListener(portMessageHandler);
  };

  chrome.runtime.onConnect.addListener(connectHandler);

  return () => {
    window.removeEventListener('message', pageReadyHandler);
    chrome.runtime.onMessage.removeListener(runtimeMessageHandler);
    chrome.runtime.onConnect.removeListener(connectHandler);
  };
}

function bootstrapContentScript(): void {
  const buildId = getContentScriptBuildId();
  const existing = window.__padivuContentScript;

  if (existing?.buildId === buildId) return;

  existing?.cleanup();
  isPageReady = false;
  pendingImport = null;
  resetTransferReassemblyState(transferState);

  window.__padivuContentScript = {
    buildId,
    cleanup: registerContentScriptListeners(),
  };
}

bootstrapContentScript();

/** Required by @crxjs/vite-plugin content-script loader */
export function onExecute(): void {
  bootstrapContentScript();
}

export {};
