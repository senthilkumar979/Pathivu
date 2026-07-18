import { describe, expect, it, vi } from 'vitest';
import { ErrorMessages } from '@padivu/shared';
import { mapMicrophoneError, warmUpMicrophonePermission } from './microphoneService';

describe('mapMicrophoneError', () => {
  it('maps permission denial', () => {
    expect(mapMicrophoneError(new DOMException('Denied', 'NotAllowedError'))).toBe(
      ErrorMessages.MIC_DENIED,
    );
  });

  it('maps other failures to unavailable', () => {
    expect(mapMicrophoneError(new DOMException('Failed', 'NotFoundError'))).toBe(
      ErrorMessages.MIC_UNAVAILABLE,
    );
  });
});

describe('warmUpMicrophonePermission', () => {
  it('stops tracks after permission is granted', async () => {
    const stop = vi.fn();
    vi.stubGlobal('navigator', {
      mediaDevices: {
        getUserMedia: vi.fn(async () => ({
          getTracks: () => [{ stop }],
        })),
      },
    });

    const result = await warmUpMicrophonePermission();

    expect(result.granted).toBe(true);
    expect(stop).toHaveBeenCalled();
  });
});
