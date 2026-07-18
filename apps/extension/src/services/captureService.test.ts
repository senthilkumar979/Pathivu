import { describe, expect, it } from 'vitest';
import {
  getDisplayMediaConstraints,
  mapCaptureError,
  validateDisplayStream,
} from './captureService';
import { ErrorMessages } from '@padivu/shared';

describe('getDisplayMediaConstraints', () => {
  it('prefers the current tab without mandatory displaySurface', () => {
    const constraints = getDisplayMediaConstraints('tab');

    expect(constraints.preferCurrentTab).toBe(true);
    expect(constraints.selfBrowserSurface).toBe('include');
    expect(constraints.audio).toBe(true);
    expect(constraints.video).toMatchObject({
      width: { ideal: 1920 },
      height: { ideal: 1080 },
      frameRate: { ideal: 30 },
    });
    expect(constraints.video).not.toHaveProperty('displaySurface');
  });

  it('targets browser windows without preferCurrentTab or displaySurface', () => {
    const constraints = getDisplayMediaConstraints('window');

    expect(constraints.preferCurrentTab).toBe(false);
    expect(constraints.selfBrowserSurface).toBeUndefined();
    expect(constraints.audio).toBe(true);
    expect(constraints.video).not.toHaveProperty('displaySurface');
  });

  it('targets the full screen without mandatory displaySurface', () => {
    const constraints = getDisplayMediaConstraints('screen');

    expect(constraints.preferCurrentTab).toBe(false);
    expect(constraints.audio).toBe(true);
    expect(constraints.video).not.toHaveProperty('displaySurface');
  });

  it('uses video-only relaxed constraints on retry', () => {
    const constraints = getDisplayMediaConstraints('window', 'videoOnly');

    expect(constraints.video).toBe(true);
    expect(constraints.audio).toBe(false);
    expect(constraints.preferCurrentTab).toBe(false);
  });
});

describe('validateDisplayStream', () => {
  it('rejects streams without a video track', () => {
    const stream = new MediaStream();

    expect(() => validateDisplayStream(stream)).toThrow(ErrorMessages.CAPTURE_FAILED);
  });

  it('rejects streams whose video track already ended', () => {
    const track = { readyState: 'ended' } as MediaStreamTrack;
    const stream = { getVideoTracks: () => [track] } as MediaStream;

    expect(() => validateDisplayStream(stream)).toThrow(ErrorMessages.CAPTURE_NOT_READABLE);
  });
});

describe('mapCaptureError', () => {
  it('maps user cancellation to a friendly message', () => {
    expect(mapCaptureError(new DOMException('Permission dismissed', 'AbortError'))).toBe(
      ErrorMessages.CAPTURE_CANCELLED,
    );
  });

  it('maps permission denial to a permission message', () => {
    expect(mapCaptureError(new DOMException('Permission denied', 'NotAllowedError'))).toBe(
      ErrorMessages.PERMISSION_DENIED,
    );
  });

  it('maps unreadable capture sources', () => {
    expect(mapCaptureError(new DOMException('Could not start video source', 'NotReadableError'))).toBe(
      ErrorMessages.CAPTURE_NOT_READABLE,
    );
  });

  it('maps overconstrained capture sources', () => {
    expect(mapCaptureError(new DOMException('Constraints not satisfied', 'OverconstrainedError'))).toBe(
      ErrorMessages.CAPTURE_OVERCONSTRAINED,
    );
  });

  it('preserves pre-mapped ErrorMessages', () => {
    expect(mapCaptureError(new Error(ErrorMessages.OFFSCREEN_UNAVAILABLE))).toBe(
      ErrorMessages.OFFSCREEN_UNAVAILABLE,
    );
  });
});
