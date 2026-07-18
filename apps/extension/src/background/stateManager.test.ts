import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorMessages } from '@padivu/shared';

const storageSession = new Map<string, unknown>();
const storageLocal = new Map<string, unknown>();

vi.mock('@/services/transferService', () => ({
  transferRecording: vi.fn(),
}));

vi.mock('@/constants/defaults', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/constants/defaults')>();
  return {
    ...actual,
    OFFSCREEN_DOCUMENT_PATH: 'offscreen.html',
  };
});

const chromeMock = {
  storage: {
    session: {
      set: vi.fn(async (value: Record<string, unknown>) => {
        for (const [key, data] of Object.entries(value)) {
          storageSession.set(key, data);
        }
      }),
      get: vi.fn(async (key: string) => ({
        [key]: storageSession.get(key),
      })),
    },
    local: {
      get: vi.fn(async (key: string) => ({
        [key]: storageLocal.get(key),
      })),
    },
  },
  runtime: {
    sendMessage: vi.fn(async () => undefined),
    getContexts: vi.fn(async () => []),
    ContextType: { OFFSCREEN_DOCUMENT: 'OFFSCREEN_DOCUMENT' },
  },
  offscreen: {
    createDocument: vi.fn(async () => undefined),
    closeDocument: vi.fn(async () => undefined),
    Reason: {
      USER_MEDIA: 'USER_MEDIA',
      DISPLAY_MEDIA: 'DISPLAY_MEDIA',
      AUDIO_PLAYBACK: 'AUDIO_PLAYBACK',
    },
  },
};

vi.stubGlobal('chrome', chromeMock);

describe('stateManager capture flow', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    storageSession.clear();
    storageLocal.clear();
    vi.useRealTimers();

    chromeMock.runtime.getContexts.mockResolvedValue([]);
    chromeMock.offscreen.createDocument.mockImplementation(async () => {
      const { handleOffscreenReady } = await import('./stateManager');
      chromeMock.runtime.getContexts.mockResolvedValue([{ id: 'offscreen' }]);
      handleOffscreenReady();
    });

    const { resetToIdle } = await import('./stateManager');
    resetToIdle();
  });

  it('transitions from starting to waiting_for_picker when picker opens', async () => {
    const { handleStartRecording, handleCapturePickerOpening, getCurrentState } = await import(
      './stateManager'
    );

    chromeMock.runtime.getContexts.mockResolvedValueOnce([{ id: 'offscreen' }]);

    await handleStartRecording({ enableMic: false, captureType: 'tab' });
    expect(getCurrentState().state).toBe('starting');

    handleCapturePickerOpening();
    expect(getCurrentState().state).toBe('waiting_for_picker');
  });

  it('times out starting state after 60 seconds', async () => {
    vi.useFakeTimers();

    const { handleStartRecording, handleCapturePickerOpening, getCurrentState } = await import(
      './stateManager'
    );

    chromeMock.runtime.getContexts.mockResolvedValueOnce([{ id: 'offscreen' }]);

    await handleStartRecording({ enableMic: false, captureType: 'window' });
    handleCapturePickerOpening();
    expect(getCurrentState().state).toBe('waiting_for_picker');

    await vi.advanceTimersByTimeAsync(60_000);

    expect(getCurrentState().state).toBe('error');
    expect(getCurrentState().error).toBe(ErrorMessages.CAPTURE_TIMEOUT);
  });

  it('clears starting timeout when recording starts', async () => {
    vi.useFakeTimers();

    const { handleStartRecording, handleRecordingStarted, getCurrentState } = await import(
      './stateManager'
    );

    chromeMock.runtime.getContexts.mockResolvedValueOnce([{ id: 'offscreen' }]);

    await handleStartRecording({ enableMic: true, captureType: 'tab' });
    handleRecordingStarted({
      captureType: 'tab',
      title: 'Recording',
      startedAt: Date.now(),
    });

    expect(getCurrentState().state).toBe('recording');

    await vi.advanceTimersByTimeAsync(60_000);
    expect(getCurrentState().state).toBe('recording');
  });

  it('cancels an in-progress start', async () => {
    const { handleStartRecording, handleCancelStart, getCurrentState } = await import(
      './stateManager'
    );

    await handleStartRecording({ enableMic: false, captureType: 'tab' });
    await handleCancelStart();

    expect(getCurrentState().state).toBe('idle');
    expect(chromeMock.offscreen.closeDocument).toHaveBeenCalled();
  });
});
