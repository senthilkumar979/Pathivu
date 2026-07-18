'use client';

import { useObjectUrl } from '@/hooks/useObjectUrl';
import { cn } from '@/lib/cn';
import { VideoPlayerControls } from './VideoPlayerControls';
import type { VideoPlayerProps } from './VideoPlayer.types';
import { useVideoPlayer } from './useVideoPlayer';

export const VideoPlayer = ({ blob, objectUrl: externalUrl, className, autoPlay = false, ariaLabel = 'Video player' }: VideoPlayerProps) => {
  const internalUrl = useObjectUrl(externalUrl ? null : blob);
  const objectUrl = externalUrl ?? internalUrl;

  const {
    videoRef,
    isPlaying,
    currentTime,
    duration,
    buffered,
    volume,
    isMuted,
    playbackSpeed,
    isFullscreen,
    showControls,
    togglePlay,
    seek,
    toggleMute,
    changeVolume,
    changeSpeed,
    toggleFullscreen,
    revealControls,
    handleTimeUpdate,
    handleLoadedMetadata,
    handlePlay,
    handlePause,
  } = useVideoPlayer({ objectUrl, autoPlay });

  if (!objectUrl) {
    return (
      <div className={cn('flex aspect-video items-center justify-center rounded-xl bg-muted', className)}>
        <p className="text-sm text-muted-foreground">No video source</p>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label={ariaLabel}
      className={cn('group relative overflow-hidden rounded-xl bg-black', className)}
      onMouseMove={revealControls}
      onMouseLeave={() => {
        if (isPlaying) revealControls();
      }}
    >
      <video
        ref={videoRef}
        className="aspect-video w-full bg-black"
        playsInline
        aria-label={ariaLabel}
        onClick={togglePlay}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onPlay={handlePlay}
        onPause={handlePause}
      />
      <VideoPlayerControls
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        buffered={buffered}
        volume={volume}
        isMuted={isMuted}
        playbackSpeed={playbackSpeed}
        isFullscreen={isFullscreen}
        showControls={showControls}
        onTogglePlay={togglePlay}
        onSeek={seek}
        onToggleMute={toggleMute}
        onVolumeChange={changeVolume}
        onSpeedChange={changeSpeed}
        onToggleFullscreen={toggleFullscreen}
      />
    </div>
  );
};
