import {
  createDefaultTitle,
  ErrorMessages,
} from '@padivu/shared';
import {
  armTransferAlarm,
  clearTransferAlarm,
} from '@/background/transferAlarm';
import {
  clearPendingTransfer,
  getPendingTransfer,
  type TransferMetadata,
} from '@/background/pendingTransferStore';
import type { TransferChunkPayload } from '@/types/extension';
import { CONTENT_PORT_NAME } from '@/types/extension';
import { downloadRecordingBlob } from '@/services/downloadRecording';
import { preparePendingTransfer } from '@/services/preparePendingTransfer';
import { getContentScriptBuildId } from '@/constants/contentScriptBuild';
import { cloneArrayBuffer, encodeTransferChunkData } from '@/utils/chunkUtils';
import { logTransferStep } from '@/utils/transferDebug';

export const TRANSFER_TIMEOUT_MS = 45_000;
const TAB_LOAD_TIMEOUT_MS = 25_000;
const CONTENT_SCRIPT_WAIT_MS = 20_000;
const HYDRATION_DELAY_MS = 1_500;
const INJECT_RETRY_MS = 400;
const FIRST_CHUNK_ACK_MS = 10_000;

export interface TransferResult {
  success: boolean;
  method: 'web-app' | 'download';
  error?: string;
}

export type { TransferMetadata } from '@/background/pendingTransferStore';

export interface TransferOptions {
  signal?: AbortSignal;
}

interface PortMessage {
  type: string;
  buildId?: string;
  error?: string;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new Error(ErrorMessages.TRANSFER_INTERRUPTED);
  }
}

function getImportUrl(webAppUrl: string): string {
  const base = webAppUrl.replace(/\/$/, '');
  return `${base}/recordings/import?padivu_transfer=${Date.now()}`;
}

function normalizeWebAppOrigin(webAppUrl: string): string {
  return webAppUrl.replace(/\/$/, '');
}

function getContentScriptLoaderFiles(): string[] {
  const manifest = chrome.runtime.getManifest() as chrome.runtime.ManifestV3;
  return manifest.content_scripts?.[0]?.js ?? [];
}

async function waitForTabLoad(tabId: number): Promise<void> {
  const tab = await chrome.tabs.get(tabId);
  if (tab.status === 'complete') return;

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(listener);
      reject(new Error(ErrorMessages.WEB_APP_PAGE_NOT_READY));
    }, TAB_LOAD_TIMEOUT_MS);

    const listener = (updatedTabId: number, changeInfo: chrome.tabs.TabChangeInfo) => {
      if (updatedTabId !== tabId || changeInfo.status !== 'complete') return;
      clearTimeout(timer);
      chrome.tabs.onUpdated.removeListener(listener);
      resolve();
    };

    chrome.tabs.onUpdated.addListener(listener);
  });
}

async function injectContentScriptLoader(tabId: number): Promise<void> {
  const files = getContentScriptLoaderFiles();
  if (!files.length) return;

  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      func: () => {
        window.__padivuContentScript?.cleanup();
        delete window.__padivuContentScript;
      },
    });
    await chrome.scripting.executeScript({
      target: { tabId },
      files: [...files],
    });
  } catch (error) {
    console.warn('[Padivu transfer] Loader injection failed:', error);
  }
}

async function pingContentScript(tabId: number): Promise<boolean> {
  try {
    const response = (await chrome.tabs.sendMessage(tabId, { type: 'PING' }));
    return (
      response?.type === 'CONTENT_SCRIPT_READY' &&
      response.buildId === getContentScriptBuildId()
    );
  } catch {
    return false;
  }
}

async function waitForContentScript(tabId: number): Promise<void> {
  const deadline = Date.now() + CONTENT_SCRIPT_WAIT_MS;

  while (Date.now() < deadline) {
    if (await pingContentScript(tabId)) return;
    await injectContentScriptLoader(tabId);
    await delay(INJECT_RETRY_MS);
  }

  throw new Error(ErrorMessages.CONTENT_SCRIPT_UNAVAILABLE);
}

async function findOrCreateImportTab(webAppUrl: string): Promise<number> {
  const origin = normalizeWebAppOrigin(webAppUrl);
  const importUrl = getImportUrl(webAppUrl);
  const allTabs = await chrome.tabs.query({});
  const existing = allTabs.find(
    (tab) => tab.id && tab.url?.startsWith(origin),
  );

  if (existing?.id) {
    await chrome.tabs.update(existing.id, { url: importUrl, active: true });
    await waitForTabLoad(existing.id);
    await delay(HYDRATION_DELAY_MS);
    return existing.id;
  }

  const created = await chrome.tabs.create({ url: importUrl, active: true });
  if (!created.id) {
    throw new Error(ErrorMessages.WEB_APP_NOT_CONNECTED);
  }

  await waitForTabLoad(created.id);
  await delay(HYDRATION_DELAY_MS);
  return created.id;
}

function generateTransferId(): string {
  return `transfer-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function pushChunksViaContentScript(
  tabId: number,
  chunks: ArrayBuffer[],
  metadata: TransferMetadata,
  onProgress: (progress: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const port = chrome.tabs.connect(tabId, { name: CONTENT_PORT_NAME });
    const transferId = generateTransferId();
    let chunkIndex = 0;
    let settled = false;
    let ackTimer: ReturnType<typeof setTimeout> | null = null;

    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      if (ackTimer) clearTimeout(ackTimer);
      try {
        port.disconnect();
      } catch {
        // ignore
      }
      if (error) reject(error);
      else resolve();
    };

    const sendNextChunk = () => {
      throwIfAborted(signal);

      const source = chunks[chunkIndex];
      if (!source) return;

      const payload: TransferChunkPayload = {
        transferId,
        chunkIndex,
        totalChunks: chunks.length,
        data: encodeTransferChunkData(cloneArrayBuffer(source)),
        isLast: chunkIndex === chunks.length - 1,
        metadata,
      };

      if (chunkIndex === 0) {
        ackTimer = setTimeout(() => {
          finish(new Error(ErrorMessages.CONTENT_SCRIPT_UNAVAILABLE));
        }, FIRST_CHUNK_ACK_MS);
      }

      try {
        port.postMessage({ type: 'TRANSFER_CHUNK', payload });
      } catch (error) {
        finish(error instanceof Error ? error : new Error(ErrorMessages.TRANSFER_FAILED));
        return;
      }

      const ratio = (chunkIndex + 1) / chunks.length;
      onProgress(20 + Math.round(ratio * 75));
    };

    port.onMessage.addListener((message: PortMessage) => {
      if (message.type === 'TRANSFER_ACK') {
        if (ackTimer) {
          clearTimeout(ackTimer);
          ackTimer = null;
        }

        chunkIndex += 1;
        if (chunkIndex < chunks.length) {
          sendNextChunk();
        }
        return;
      }

      if (message.type === 'TRANSFER_ERROR') {
        finish(new Error(message.error ?? ErrorMessages.TRANSFER_FAILED));
        return;
      }

      if (message.type === 'TRANSFER_COMPLETE') {
        onProgress(100);
        finish();
      }
    });

    port.onDisconnect.addListener(() => {
      if (!settled) {
        finish(new Error(ErrorMessages.CONTENT_SCRIPT_UNAVAILABLE));
      }
    });

    sendNextChunk();
  });
}

export async function deliverPendingTransferToTab(
  tabId: number,
  onProgress: (progress: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  const pending = getPendingTransfer();
  if (!pending) {
    throw new Error(ErrorMessages.INVALID_RECORDING_DATA);
  }

  throwIfAborted(signal);
  onProgress(15);
  await waitForContentScript(tabId);
  onProgress(20);
  throwIfAborted(signal);
  await pushChunksViaContentScript(tabId, pending.chunks, pending.metadata, onProgress, signal);
}

export async function deliverPendingTransfer(
  webAppUrl: string,
  onProgress: (progress: number) => void,
  signal?: AbortSignal,
): Promise<TransferResult> {
  await armTransferAlarm();
  onProgress(15);
  await logTransferStep('transfer.open_tab');

  try {
    throwIfAborted(signal);
    const tabId = await findOrCreateImportTab(webAppUrl);
    await logTransferStep('transfer.tab_ready', `tab ${tabId}`);
    await deliverPendingTransferToTab(tabId, onProgress, signal);
    await clearTransferAlarm();
    clearPendingTransfer();
    return { success: true, method: 'web-app' };
  } catch (error) {
    await clearTransferAlarm();
    const pending = getPendingTransfer();

    if (signal?.aborted) {
      if (pending) {
        return runDownloadFallback(pending.blob, pending.metadata, onProgress, ErrorMessages.TRANSFER_INTERRUPTED);
      }
      clearPendingTransfer();
      return {
        success: false,
        method: 'download',
        error: ErrorMessages.TRANSFER_INTERRUPTED,
      };
    }

    if (pending) {
      return runDownloadFallback(pending.blob, pending.metadata, onProgress, error);
    }

    clearPendingTransfer();
    return {
      success: false,
      method: 'download',
      error: error instanceof Error ? error.message : ErrorMessages.TRANSFER_FAILED,
    };
  }
}

export async function retryPendingTransferToTab(tabId: number): Promise<boolean> {
  const pending = getPendingTransfer();
  if (!pending) return false;

  try {
    await deliverPendingTransferToTab(tabId, pending.onProgress);
    await clearTransferAlarm();
    clearPendingTransfer();
    return true;
  } catch (error) {
    console.warn('[Padivu transfer] Retry to import tab failed:', error);
    return false;
  }
}
async function runDownloadFallback(
  blob: Blob,
  metadata: TransferMetadata,
  onProgress: (progress: number) => void,
  error: unknown,
): Promise<TransferResult> {
  try {
    await downloadRecordingBlob(blob, metadata.title);
    onProgress(100);
    return {
      success: true,
      method: 'download',
      error: error instanceof Error ? error.message : ErrorMessages.TRANSFER_FAILED,
    };
  } catch (downloadError) {
    console.error('[Padivu transfer] Download fallback failed:', downloadError);
    return {
      success: false,
      method: 'download',
      error: ErrorMessages.TRANSFER_FAILED,
    };
  }
}

export async function transferRecording(
  blob: Blob,
  webAppUrl: string,
  metadata: TransferMetadata,
  onProgress: (progress: number) => void,
  options?: TransferOptions,
): Promise<TransferResult> {
  const { signal } = options ?? {};

  try {
    throwIfAborted(signal);
    onProgress(8);
    await preparePendingTransfer(blob, metadata, onProgress);
    throwIfAborted(signal);
    return await deliverPendingTransfer(webAppUrl, onProgress, signal);
  } catch (error) {
    if (signal?.aborted) {
      clearPendingTransfer();
      return runDownloadFallback(blob, metadata, onProgress, ErrorMessages.TRANSFER_INTERRUPTED);
    }

    clearPendingTransfer();
    return runDownloadFallback(blob, metadata, onProgress, error);
  }
}

export function createTransferTitle(): string {
  return createDefaultTitle('Recording');
}
