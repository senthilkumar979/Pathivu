import {
  getCurrentState,
  handleCancelStart,
  handleCancelTransfer,
  handleCapturePickerOpening,
  handlePauseRecording,
  handleRecordingError,
  handleRecordingPaused,
  handleRecordingResumed,
  handleRecordingStarted,
  handleOffscreenReady,
  handleRecordingDataChunk,
  handleRecordingDataComplete,
  handleImportPageReady,
  handleTransferTrace,
  handleResumeRecording,
  handleStartRecording,
  handleStopRecording,
  restoreState,
  resetToIdle,
  setIdleAfterTransferFallback,
} from './stateManager';
import { resetRecordingDataQueue, enqueueRecordingDataTask } from './recordingDataQueue';
import { initExternalTransferBridge } from './externalTransferBridge';
import {
  createTransferFallbackHandler,
  initTransferAlarmHandler,
} from './transferAlarmHandler';
import type { ExtensionMessage } from '@/types/extension';
import { ExtensionMessageType } from '@/types/extension';

async function init(): Promise<void> {
  initExternalTransferBridge();
  initTransferAlarmHandler(
    createTransferFallbackHandler(getCurrentState, setIdleAfterTransferFallback),
  );
  await restoreState();
}

void init();

chrome.runtime.onMessage.addListener((message: ExtensionMessage, sender, sendResponse) => {
  void handleMessage(message, sender)
    .then((response) => {
      sendResponse(response ?? { ok: true });
    })
    .catch((error: unknown) => {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      sendResponse({ ok: false, error: errorMessage });
    });
  return true;
});

async function handleMessage(
  message: ExtensionMessage,
  sender?: chrome.runtime.MessageSender,
): Promise<unknown> {
  switch (message.type) {
    case ExtensionMessageType.GET_STATE:
      return getCurrentState();

    case ExtensionMessageType.START_RECORDING:
      await handleStartRecording(
        message.payload as
          | boolean
          | { enableMic?: boolean; captureType?: 'tab' | 'window' | 'screen' }
          | undefined,
      );
      return getCurrentState();

    case ExtensionMessageType.STOP_RECORDING:
      await handleStopRecording();
      return getCurrentState();

    case ExtensionMessageType.PAUSE_RECORDING:
      await handlePauseRecording();
      return getCurrentState();

    case ExtensionMessageType.RESUME_RECORDING:
      await handleResumeRecording();
      return getCurrentState();

    case ExtensionMessageType.RECORDING_STARTED:
      handleRecordingStarted(
        message.payload as {
          captureType: 'tab' | 'window' | 'screen';
          title: string;
          startedAt: number;
          warning?: string | null;
        },
      );
      return undefined;

    case ExtensionMessageType.RECORDING_PAUSED:
      handleRecordingPaused((message.payload as { elapsedSeconds: number }).elapsedSeconds);
      return undefined;

    case ExtensionMessageType.RECORDING_RESUMED:
      handleRecordingResumed((message.payload as { elapsedSeconds: number }).elapsedSeconds);
      return undefined;

    case ExtensionMessageType.RECORDING_DATA_CHUNK:
      await enqueueRecordingDataTask(async () => {
        handleRecordingDataChunk(
          message.payload as {
            chunkIndex: number;
            totalChunks: number;
            data: ArrayBuffer | ArrayBufferView | string;
            isLast: boolean;
            metadata: {
              duration: number;
              captureType: 'tab' | 'window' | 'screen';
              title: string;
              mimeType: string;
            };
          },
        );
      });
      return { ok: true };

    case ExtensionMessageType.RECORDING_DATA_COMPLETE:
      await enqueueRecordingDataTask(async () => {
        handleRecordingDataComplete();
      });
      return { ok: true };

    case ExtensionMessageType.RECORDING_ERROR:
      handleRecordingError((message.payload as { error: string }).error);
      return undefined;

    case ExtensionMessageType.OFFSCREEN_READY:
      handleOffscreenReady();
      return undefined;

    case ExtensionMessageType.CAPTURE_PICKER_OPENING:
      handleCapturePickerOpening();
      return undefined;

    case ExtensionMessageType.CANCEL_START:
      await handleCancelStart();
      return getCurrentState();

    case ExtensionMessageType.RESET_STATE:
      resetToIdle();
      return getCurrentState();

    case ExtensionMessageType.CANCEL_TRANSFER:
      await handleCancelTransfer();
      return getCurrentState();

    case ExtensionMessageType.TRANSFER_TRACE:
      handleTransferTrace(
        message.payload as {
          step: string;
          detail?: string;
        },
      );
      return undefined;

    case ExtensionMessageType.IMPORT_PAGE_READY:
      await handleImportPageReady(sender?.tab?.id);
      return undefined;

    default:
      return undefined;
  }
}

chrome.runtime.onInstalled.addListener(() => {
  resetToIdle();
});
