import type { RecordingMetadata } from '@padivu/shared';

export interface RecordingCardProps {
  recording: RecordingMetadata;
  onPlay: (id: string) => void;
  onDownload: (id: string) => void;
}
