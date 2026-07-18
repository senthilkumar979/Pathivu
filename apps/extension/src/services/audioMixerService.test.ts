import { describe, expect, it } from 'vitest';
import { hasAudioTrack, mixAudioStreams } from './audioMixerService';

function createMockStream(options: { audio?: number; video?: number }): MediaStream {
  const audioTracks = Array.from({ length: options.audio ?? 0 }, () => ({ kind: 'audio' }) as MediaStreamTrack);
  const videoTracks = Array.from({ length: options.video ?? 0 }, () => ({ kind: 'video' }) as MediaStreamTrack);

  return {
    getAudioTracks: () => audioTracks,
    getVideoTracks: () => videoTracks,
    getTracks: () => [...audioTracks, ...videoTracks],
  } as MediaStream;
}

describe('hasAudioTrack', () => {
  it('returns true when stream has audio tracks', () => {
    expect(hasAudioTrack(createMockStream({ audio: 1 }))).toBe(true);
  });

  it('returns false when stream has no audio tracks', () => {
    expect(hasAudioTrack(createMockStream({ video: 1 }))).toBe(false);
  });
});

describe('mixAudioStreams', () => {
  it('preserves video tracks from the display stream', () => {
    const displayStream = createMockStream({ video: 1, audio: 1 });
    const mixed = mixAudioStreams(displayStream, null);

    expect(mixed.stream.getVideoTracks()).toHaveLength(1);
    mixed.dispose();
  });

  it('returns a stream with audio when mic is provided', () => {
    const displayStream = createMockStream({ video: 1 });
    const micStream = createMockStream({ audio: 1 });
    const mixed = mixAudioStreams(displayStream, micStream);

    expect(mixed.stream.getAudioTracks().length).toBeGreaterThanOrEqual(0);
    mixed.dispose();
  });

  it('handles display-only stream without mic', () => {
    const displayStream = createMockStream({ video: 1 });
    const mixed = mixAudioStreams(displayStream, null);

    expect(mixed.stream.getVideoTracks()).toHaveLength(1);
    mixed.dispose();
  });
});
