'use client';

import { Skeleton } from '@/components/atoms/Skeleton';
import { RecordingCard } from '@/components/organisms/RecordingCard';
import type { RecordingGridProps } from './RecordingGrid.types';

const SKELETON_COUNT = 6;

export const RecordingGrid = ({ recordings, isLoading, onPlay, onDownload }: RecordingGridProps) => {
  if (isLoading) {
    return (
      <div
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        aria-label="Loading recordings"
        aria-busy="true"
      >
        {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
          <div key={index} className="space-y-3 rounded-xl border border-border p-4">
            <Skeleton className="aspect-video w-full rounded-lg" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {recordings.map((recording) => (
        <RecordingCard
          key={recording.id}
          recording={recording}
          onPlay={onPlay}
          onDownload={onDownload}
        />
      ))}
    </div>
  );
};
