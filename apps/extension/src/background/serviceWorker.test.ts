import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExtensionMessageType } from '@/types/extension';

const stateManagerMocks = vi.hoisted(() => ({
  handleRecordingDataChunk: vi.fn(),
  handleRecordingDataComplete: vi.fn(),
  handleImportPageReady: vi.fn(),
  getCurrentState: vi.fn(() => ({ state: 'idle' })),
}));

vi.mock('./stateManager', () => ({
  ...stateManagerMocks,
  handleCancelStart: vi.fn(),
  handleCancelTransfer: vi.fn(),
  handleCapturePickerOpening: vi.fn(),
  handlePauseRecording: vi.fn(),
  handleRecordingError: vi.fn(),
  handleRecordingPaused: vi.fn(),
  handleRecordingResumed: vi.fn(),
  handleRecordingStarted: vi.fn(),
  handleOffscreenReady: vi.fn(),
  handleResumeRecording: vi.fn(),
  handleStartRecording: vi.fn(),
  handleStopRecording: vi.fn(),
  restoreState: vi.fn(async () => undefined),
  resetToIdle: vi.fn(),
  setIdleAfterTransferFallback: vi.fn(),
}));

vi.mock('./transferAlarmHandler', () => ({
  initTransferAlarmHandler: vi.fn(),
  createTransferFallbackHandler: vi.fn(),
}));

vi.mock('./externalTransferBridge', () => ({
  initExternalTransferBridge: vi.fn(),
}));

const sendResponse = vi.fn();

vi.stubGlobal('chrome', {
  runtime: {
    onMessage: {
      addListener: vi.fn(),
    },
    onInstalled: {
      addListener: vi.fn(),
    },
  },
  alarms: {
    onAlarm: {
      addListener: vi.fn(),
    },
  },
});

describe('serviceWorker message responses', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    vi.resetModules();

    let messageListener:
      | ((
          message: { type: string },
          sender: unknown,
          respond: typeof sendResponse,
        ) => boolean)
      | null = null;

    vi.stubGlobal('chrome', {
      runtime: {
        onMessage: {
          addListener: vi.fn((listener: typeof messageListener) => {
            messageListener = listener;
          }),
        },
        onInstalled: {
          addListener: vi.fn(),
        },
      },
      alarms: {
        onAlarm: {
          addListener: vi.fn(),
        },
      },
    });

    await import('./serviceWorker');

    expect(messageListener).not.toBeNull();

    (globalThis as { dispatchMessage?: (type: string) => Promise<void> }).dispatchMessage = async (
      type: string,
    ) => {
      if (!messageListener) throw new Error('Listener not registered');

      await new Promise<void>((resolve) => {
        const responded = messageListener({ type }, {}, (response) => {
          sendResponse(response);
          resolve();
        });
        expect(responded).toBe(true);
      });
    };
  });

  it('acknowledges recording data chunks so offscreen sendMessage can continue', async () => {
    const dispatchMessage = (globalThis as { dispatchMessage?: (type: string) => Promise<void> })
      .dispatchMessage;

    await dispatchMessage?.(ExtensionMessageType.RECORDING_DATA_CHUNK);

    expect(stateManagerMocks.handleRecordingDataChunk).toHaveBeenCalled();
    expect(sendResponse).toHaveBeenCalledWith({ ok: true });
  });

  it('acknowledges recording data complete messages', async () => {
    const dispatchMessage = (globalThis as { dispatchMessage?: (type: string) => Promise<void> })
      .dispatchMessage;

    await dispatchMessage?.(ExtensionMessageType.RECORDING_DATA_COMPLETE);

    expect(stateManagerMocks.handleRecordingDataComplete).toHaveBeenCalled();
    expect(sendResponse).toHaveBeenCalledWith({ ok: true });
  });
});
