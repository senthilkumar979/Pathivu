import { logTransferStep } from '@/utils/transferDebug';

let recordingDataChain = Promise.resolve();

export function enqueueRecordingDataTask(task: () => void | Promise<void>): Promise<void> {
  recordingDataChain = recordingDataChain
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : 'Unknown queue error';
      void logTransferStep('assembly.queue_recover', message);
    })
    .then(async () => {
      await task();
    });

  return recordingDataChain;
}

export function resetRecordingDataQueue(): void {
  recordingDataChain = Promise.resolve();
}
