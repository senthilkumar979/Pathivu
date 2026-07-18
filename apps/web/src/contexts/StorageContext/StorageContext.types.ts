import type { Recording, RecordingMetadata } from '@padivu/shared';

export interface StorageContextValue {
  recordings: RecordingMetadata[];
  isLoading: boolean;
  error: string | null;
  refreshRecordings: () => Promise<void>;
  saveRecording: (recording: Recording) => Promise<void>;
  getRecording: (id: string) => Promise<Recording | null>;
  updateRecording: (id: string, updates: Partial<RecordingMetadata>) => Promise<void>;
  deleteRecording: (id: string) => Promise<void>;
  clearRecordings: () => Promise<void>;
}
