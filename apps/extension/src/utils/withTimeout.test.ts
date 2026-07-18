import { afterEach, describe, expect, it, vi } from 'vitest';
import { withTimeout } from './withTimeout';

describe('withTimeout', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('resolves when the promise completes before the timeout', async () => {
    await expect(withTimeout(Promise.resolve('ok'), 1000, 'timed out')).resolves.toBe('ok');
  });

  it('rejects when the promise exceeds the timeout', async () => {
    vi.useFakeTimers();

    const pending = withTimeout(
      new Promise<string>((resolve) => {
        setTimeout(() => resolve('late'), 2000);
      }),
      1000,
      'timed out',
    );

    const assertion = expect(pending).rejects.toThrow('timed out');
    await vi.advanceTimersByTimeAsync(1000);
    await assertion;
  });

  it('rejects with the original error when the promise fails early', async () => {
    await expect(
      withTimeout(Promise.reject(new Error('boom')), 1000, 'timed out'),
    ).rejects.toThrow('boom');
  });
});
