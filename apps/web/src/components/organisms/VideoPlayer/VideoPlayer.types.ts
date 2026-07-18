export interface VideoPlayerProps {
  blob?: Blob;
  objectUrl?: string;
  className?: string;
  autoPlay?: boolean;
  ariaLabel?: string;
}

export const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
export type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number];
