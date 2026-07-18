import { downloadRecordingBlob } from '@/services/downloadRecording';
import { clearPendingTransfer, getPendingTransfer } from './pendingTransferStore';

export const TRANSFER_ALARM_NAME = 'padivu-transfer-fallback';
export const TRANSFER_ALARM_DELAY_MS = 45_000;

export async function armTransferAlarm(): Promise<void> {
  await chrome.alarms.create(TRANSFER_ALARM_NAME, {
    when: Date.now() + TRANSFER_ALARM_DELAY_MS,
  });
}

export async function clearTransferAlarm(): Promise<void> {
  await chrome.alarms.clear(TRANSFER_ALARM_NAME);
}

export async function executeTransferFallback(): Promise<boolean> {
  const pending = getPendingTransfer();
  if (!pending) return false;

  try {
    await downloadRecordingBlob(pending.blob, pending.metadata.title);
  } catch (error) {
    console.error('[Padivu transfer] Download fallback failed:', error);
    return false;
  } finally {
    clearPendingTransfer();
  }

  return true;
}
