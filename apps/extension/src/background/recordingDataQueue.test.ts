import { describe, expect, it, vi } from 'vitest';
import { enqueueRecordingDataTask, resetRecordingDataQueue } from './recordingDataQueue';

describe('recordingDataQueue', () => {
  it('processes recording data tasks sequentially', async () => {
    resetRecordingDataQueue();
    const order: number[] = [];

    const first = enqueueRecordingDataTask(async () => {
      await new Promise((resolve) => {
        setTimeout(() => resolve(undefined), 10);
      });
      order.push(1);
    });

    const second = enqueueRecordingDataTask(() => {
      order.push(2);
    });

    await Promise.all([first, second]);
    expect(order).toEqual([1, 2]);
  });

  it('continues processing after a failed task', async () => {
    resetRecordingDataQueue();
    const order: number[] = [];

    await expect(
      enqueueRecordingDataTask(() => {
        throw new Error('chunk failed');
      }),
    ).rejects.toThrow('chunk failed');

    await enqueueRecordingDataTask(() => {
      order.push(2);
    });

    expect(order).toEqual([2]);
  });
});
