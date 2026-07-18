import { ErrorMessages } from '@padivu/shared';
import {
  clearTransferAlarm,
  executeTransferFallback,
  TRANSFER_ALARM_NAME,
} from '@/background/transferAlarm';

export function initTransferAlarmHandler(
  onFallbackComplete: (downloaded: boolean) => void,
): void {
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name !== TRANSFER_ALARM_NAME) return;

    void (async () => {
      await clearTransferAlarm();
      const downloaded = await executeTransferFallback();
      onFallbackComplete(downloaded);
    })();
  });
}

export function createTransferFallbackHandler(
  getState: () => { state: string },
  setIdleWithWarning: (message: string) => void,
): (downloaded: boolean) => void {
  return (downloaded) => {
    if (getState().state !== 'transferring') return;

    setIdleWithWarning(
      downloaded ? ErrorMessages.TRANSFER_TIMEOUT : ErrorMessages.TRANSFER_FAILED,
    );
  };
}
