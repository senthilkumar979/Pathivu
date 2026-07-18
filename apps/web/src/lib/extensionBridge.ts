import {
  coerceToArrayBuffer,
  ExtensionBridgeMessageType,
  ErrorMessages,
  PADIVU_EXTENSION_ID_GLOBAL,
  PADIVU_EXTENSION_READY_EVENT,
  WEB_IMPORT_PORT_NAME,
} from '@padivu/shared';
import type { CaptureType } from '@padivu/shared';

interface ChromeRuntimePort {
  postMessage: (message: unknown) => void;
  onMessage: {
    addListener: (callback: (message: ExternalTransferMessage) => void) => void;
  };
  onDisconnect: {
    addListener: (callback: () => void) => void;
  };
  disconnect: () => void;
}

interface ChromeRuntimeApi {
  connect: (extensionId: string, connectInfo: { name: string }) => ChromeRuntimePort;
}

interface ExternalTransferMessage {
  type: string;
  error?: string;
  metadata?: {
    title: string;
    captureType: CaptureType;
    duration: number;
    mimeType?: string;
  };
  totalChunks?: number;
  mimeType?: string;
  chunkIndex?: number;
  data?: ArrayBuffer | ArrayBufferView | string;
  isLast?: boolean;
}

export interface ExtensionTransferResult {
  blob: Blob;
  metadata: {
    title: string;
    captureType: CaptureType;
    duration: number;
  };
}

function getChromeRuntime(): ChromeRuntimeApi | null {
  if (typeof window === 'undefined') return null;
  const runtime = (window as unknown as { chrome?: { runtime?: ChromeRuntimeApi } }).chrome
    ?.runtime;
  return runtime?.connect ? runtime : null;
}

function readExtensionIdFromWindow(): string | null {
  const id = (window as unknown as Record<string, string | undefined>)[PADIVU_EXTENSION_ID_GLOBAL];
  return id ?? null;
}

export function waitForExtensionBridge(timeoutMs = 60_000): Promise<string> {
  const existingId = readExtensionIdFromWindow();
  if (existingId) return Promise.resolve(existingId);

  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error(ErrorMessages.EXTENSION_NOT_CONNECTED));
    }, timeoutMs);

    const onReady = (event: Event) => {
      const customEvent = event as CustomEvent<{ extensionId?: string }>;
      const extensionId = customEvent.detail.extensionId ?? readExtensionIdFromWindow();
      if (!extensionId) return;

      window.clearTimeout(timer);
      resolve(extensionId);
    };

    window.addEventListener(PADIVU_EXTENSION_READY_EVENT, onReady, { once: true });
  });
}

export function requestTransferFromExtension(
  extensionId: string,
  onProgress?: (progress: number) => void,
): Promise<ExtensionTransferResult> {
  const runtime = getChromeRuntime();
  if (!runtime) {
    return Promise.reject(new Error(ErrorMessages.EXTENSION_NOT_CONNECTED));
  }

  return new Promise((resolve, reject) => {
    const port = runtime.connect(extensionId, { name: WEB_IMPORT_PORT_NAME });
    const chunks = new Map<number, ArrayBuffer>();
    let totalChunks = 0;
    let mimeType = 'video/webm';
    let metadata: ExtensionTransferResult['metadata'] | null = null;
    let settled = false;

    const finish = (error?: Error, result?: ExtensionTransferResult) => {
      if (settled) return;
      settled = true;
      try {
        port.disconnect();
      } catch {
        // Port may already be closed.
      }
      if (error) reject(error);
      else if (result) resolve(result);
    };

    port.onMessage.addListener((message: ExternalTransferMessage) => {
      switch (message.type) {
        case ExtensionBridgeMessageType.NO_PENDING_TRANSFER:
          finish(new Error(ErrorMessages.TRANSFER_FAILED));
          return;

        case ExtensionBridgeMessageType.TRANSFER_ERROR:
          finish(new Error(message.error ?? ErrorMessages.TRANSFER_FAILED));
          return;

        case ExtensionBridgeMessageType.TRANSFER_METADATA:
          if (!message.metadata) {
            finish(new Error(ErrorMessages.INVALID_RECORDING_DATA));
            return;
          }
          metadata = {
            title: message.metadata.title,
            captureType: message.metadata.captureType,
            duration: message.metadata.duration,
          };
          totalChunks = message.totalChunks ?? 0;
          mimeType = message.mimeType ?? message.metadata.mimeType ?? 'video/webm';
          onProgress?.(5);
          return;

        case ExtensionBridgeMessageType.TRANSFER_CHUNK: {
          if (message.chunkIndex === undefined || !message.data) return;
          chunks.set(message.chunkIndex, coerceToArrayBuffer(message.data));
          const progress =
            totalChunks > 0 ? Math.round((chunks.size / totalChunks) * 100) : 0;
          onProgress?.(progress);
          port.postMessage({
            type: ExtensionBridgeMessageType.TRANSFER_ACK,
            chunkIndex: message.chunkIndex,
          });
          return;
        }

        case ExtensionBridgeMessageType.TRANSFER_COMPLETE: {
          if (!metadata || chunks.size !== totalChunks) {
            finish(new Error(ErrorMessages.INVALID_RECORDING_DATA));
            return;
          }

          const buffers: ArrayBuffer[] = [];
          for (let index = 0; index < totalChunks; index += 1) {
            const chunk = chunks.get(index);
            if (!chunk) {
              finish(new Error(ErrorMessages.INVALID_RECORDING_DATA));
              return;
            }
            buffers.push(chunk);
          }

          finish(undefined, {
            blob: new Blob(buffers, { type: mimeType }),
            metadata,
          });
        }
      }
    });

    port.onDisconnect.addListener(() => {
      if (!settled) {
        finish(new Error(ErrorMessages.TRANSFER_INTERRUPTED));
      }
    });

    port.postMessage({ type: ExtensionBridgeMessageType.REQUEST_TRANSFER });
  });
}

export function isExtensionApiAvailable(): boolean {
  return getChromeRuntime() !== null;
}
