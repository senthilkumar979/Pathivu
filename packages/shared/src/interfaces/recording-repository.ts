import type { Recording, RecordingMetadata } from '../types/recording.js';

export interface IRecordingRepository {
  saveRecording(recording: Recording): Promise<void>;
  getRecording(id: string): Promise<Recording | null>;
  getAllRecordings(): Promise<RecordingMetadata[]>;
  updateRecording(id: string, updates: Partial<RecordingMetadata>): Promise<void>;
  deleteRecording(id: string): Promise<void>;
  clearRecordings(): Promise<void>;
}
