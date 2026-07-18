import type { RecordingStatus } from '@padivu/shared';

export interface RecordingContextValue {
  status: RecordingStatus;
  activeRecordingId: string | null;
  setActiveRecordingId: (id: string | null) => void;
  clearActiveRecording: () => void;
}
