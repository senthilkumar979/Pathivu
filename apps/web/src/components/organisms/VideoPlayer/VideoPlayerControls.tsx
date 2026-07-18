'use client';

import {
  Maximize,
  Minimize,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatDuration } from '@padivu/shared';
import { cn } from '@/lib/cn';
import { PLAYBACK_SPEEDS, type PlaybackSpeed } from './VideoPlayer.types';

interface VideoPlayerControlsProps {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  buffered: number;
  volume: number;
  isMuted: boolean;
  playbackSpeed: PlaybackSpeed;
  isFullscreen: boolean;
  showControls: boolean;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onToggleMute: () => void;
  onVolumeChange: (value: number) => void;
  onSpeedChange: (speed: PlaybackSpeed) => void;
  onToggleFullscreen: () => void;
}

export const VideoPlayerControls = ({
  isPlaying,
  currentTime,
  duration,
  buffered,
  volume,
  isMuted,
  playbackSpeed,
  isFullscreen,
  showControls,
  onTogglePlay,
  onSeek,
  onToggleMute,
  onVolumeChange,
  onSpeedChange,
  onToggleFullscreen,
}: VideoPlayerControlsProps) => {
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
  const bufferedProgress = duration > 0 ? (buffered / duration) * 100 : 0;

  return (
    <div
      className={cn(
        'absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/50 to-transparent px-4 pb-4 pt-10 transition-opacity duration-300',
        showControls ? 'opacity-100' : 'pointer-events-none opacity-0',
      )}
    >
      <div className="relative mb-3 h-1.5 rounded-full bg-white/20">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-white/30"
          style={{ width: `${bufferedProgress}%` }}
        />
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={currentTime}
          onChange={(event) => {
            onSeek(Number(event.target.value));
          }}
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={duration || 0}
          aria-valuenow={currentTime}
          className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent accent-accent [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-accent"
        />
        <div className="pointer-events-none absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: `${progress}%` }} />
      </div>

      <div className="flex items-center gap-3 text-white">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className="rounded-lg p-2 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {isPlaying ? <Pause size={20} /> : <Play size={20} />}
        </button>

        <span className="min-w-[7.5rem] text-xs tabular-nums">
          {formatDuration(currentTime)} / {formatDuration(duration)}
        </span>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            className="rounded-lg p-2 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {isMuted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={isMuted ? 0 : volume}
            onChange={(event) => {
              onVolumeChange(Number(event.target.value));
            }}
            aria-label="Volume"
            aria-valuemin={0}
            aria-valuemax={1}
            aria-valuenow={isMuted ? 0 : volume}
            className="h-1 w-20 cursor-pointer appearance-none rounded-full bg-white/30 accent-accent"
          />

          <select
            value={playbackSpeed}
            onChange={(event) => {
              onSpeedChange(Number(event.target.value) as PlaybackSpeed);
            }}
            aria-label="Playback speed"
            className="rounded-lg border border-white/20 bg-black/40 px-2 py-1 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {PLAYBACK_SPEEDS.map((speed) => (
              <option key={speed} value={speed}>
                {speed}x
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="rounded-lg p-2 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
          </button>
        </div>
      </div>
    </div>
  );
};
