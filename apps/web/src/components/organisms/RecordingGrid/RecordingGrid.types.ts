import type { RecordingMetadata } from '@padivu/shared';

export interface RecordingGridProps {
  recordings: RecordingMetadata[];
  isLoading: boolean;
  onPlay: (id: string) => void;
  onDownload: (id: string) => void;
}
