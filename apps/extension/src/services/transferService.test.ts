import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorMessages } from '@padivu/shared';

const pendingTransferMocks = vi.hoisted(() => {
  let pending: unknown = null;

  return {
    setPendingTransfer: vi.fn((entry: unknown) => {
      pending = entry;
    }),
    clearPendingTransfer: vi.fn(() => {
      pending = null;
    }),
    getPendingTransfer: vi.fn(() => pending),
  };
});

const alarmMocks = vi.hoisted(() => ({
  armTransferAlarm: vi.fn(async () => undefined),
  clearTransferAlarm: vi.fn(async () => undefined),
}));

const downloadMocks = vi.hoisted(() => ({
  downloadRecordingBlob: vi.fn(async () => 1),
}));

vi.mock('@/background/pendingTransferStore', () => pendingTransferMocks);
vi.mock('@/background/transferAlarm', () => ({
  armTransferAlarm: alarmMocks.armTransferAlarm,
  clearTransferAlarm: alarmMocks.clearTransferAlarm,
}));
vi.mock('@/services/downloadRecording', () => downloadMocks);

const chromeMock = {
  runtime: {
    getManifest: vi.fn(() => ({
      content_scripts: [{ js: ['assets/contentScript.ts-loader.js'] }],
    })),
  },
  tabs: {
    query: vi.fn(),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    connect: vi.fn(),
    sendMessage: vi.fn(),
    onUpdated: {
      addListener: vi.fn(),
      removeListener: vi.fn(),
    },
  },
  scripting: {
    executeScript: vi.fn(async () => []),
  },
  alarms: {
    create: vi.fn(async () => undefined),
    clear: vi.fn(async () => undefined),
  },
};

vi.stubGlobal('chrome', chromeMock);

function createMockPort(options?: { ackChunks?: boolean }) {
  const listeners: Array<(message: { type: string; payload?: unknown }) => void> = [];
  const ackChunks = options?.ackChunks ?? true;

  return {
    postMessage: vi.fn((message: { type: string; payload?: unknown }) => {
      if (message.type !== 'TRANSFER_CHUNK' || !ackChunks) return;

      queueMicrotask(() => {
        listeners.forEach((listener) => listener({ type: 'TRANSFER_ACK' }));
        listeners.forEach((listener) => listener({ type: 'TRANSFER_COMPLETE' }));
      });
    }),
    disconnect: vi.fn(),
    onMessage: {
      addListener: vi.fn((listener: (message: { type: string; payload?: unknown }) => void) => {
        listeners.push(listener);
      }),
      removeListener: vi.fn(),
    },
    onDisconnect: {
      addListener: vi.fn(),
      removeListener: vi.fn(),
    },
  };
}

describe('transferRecording', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
    vi.resetModules();
  });

  it('pushes recording to content script and completes transfer', async () => {
    chromeMock.tabs.query.mockResolvedValue([]);
    chromeMock.tabs.create.mockResolvedValue({ id: 42 });
    chromeMock.tabs.get.mockResolvedValue({
      id: 42,
      status: 'complete',
      url: 'http://localhost:3000/recordings/import',
    });
    chromeMock.tabs.sendMessage.mockImplementation(async () => {
      const { getContentScriptBuildId } = await import('@/constants/contentScriptBuild');
      return { type: 'CONTENT_SCRIPT_READY', buildId: getContentScriptBuildId() };
    });
    chromeMock.tabs.connect.mockReturnValue(createMockPort());

    const progressValues: number[] = [];
    const { transferRecording } = await import('./transferService');

    const result = await transferRecording(
      new Blob([new Uint8Array([1, 2, 3])], { type: 'video/webm' }),
      'http://localhost:3000',
      {
        title: 'Recording',
        captureType: 'tab',
        duration: 1,
        mimeType: 'video/webm',
        fileSize: 3,
      },
      (progress) => {
        progressValues.push(progress);
      },
    );

    expect(result.success).toBe(true);
    expect(result.method).toBe('web-app');
    expect(alarmMocks.armTransferAlarm).toHaveBeenCalled();
    expect(pendingTransferMocks.setPendingTransfer).toHaveBeenCalled();
    expect(chromeMock.tabs.connect).toHaveBeenCalled();
    expect(progressValues).toContain(20);
    expect(progressValues).toContain(100);
  });

  it('downloads automatically when content script never acks', async () => {
    vi.useFakeTimers();

    chromeMock.tabs.query.mockResolvedValue([
      { id: 7, url: 'http://localhost:3000/recordings/import' },
    ]);
    chromeMock.tabs.get.mockResolvedValue({
      id: 7,
      status: 'complete',
      url: 'http://localhost:3000/recordings/import',
    });
    chromeMock.tabs.update.mockResolvedValue({ id: 7 });
    chromeMock.tabs.sendMessage.mockImplementation(async () => {
      const { getContentScriptBuildId } = await import('@/constants/contentScriptBuild');
      return { type: 'CONTENT_SCRIPT_READY', buildId: getContentScriptBuildId() };
    });
    chromeMock.tabs.connect.mockReturnValue(createMockPort({ ackChunks: false }));

    const { transferRecording } = await import('./transferService');

    const transferPromise = transferRecording(
      new Blob([new Uint8Array([1, 2, 3])], { type: 'video/webm' }),
      'http://localhost:3000',
      {
        title: 'Recording',
        captureType: 'tab',
        duration: 1,
        mimeType: 'video/webm',
        fileSize: 3,
      },
      vi.fn(),
    );

    await vi.advanceTimersByTimeAsync(12_000);

    const result = await transferPromise;

    expect(result.method).toBe('download');
    expect(downloadMocks.downloadRecordingBlob).toHaveBeenCalled();
    expect(result.error).toBe(ErrorMessages.CONTENT_SCRIPT_UNAVAILABLE);
  }, 15_000);
});
