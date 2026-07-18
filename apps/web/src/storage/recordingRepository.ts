import {
  DB_STORES,
  ErrorMessages,
  type IRecordingRepository,
  type Recording,
  type RecordingMetadata,
} from '@padivu/shared';
import { getDatabase } from './indexedDbClient';

function toMetadata(recording: Recording): RecordingMetadata {
  const { blob: _blob, ...metadata } = recording;
  return metadata;
}

function runRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => {
      resolve(request.result);
    };
    request.onerror = () => {
      reject(request.error ?? new Error(ErrorMessages.UNKNOWN_ERROR));
    };
  });
}

function runTransaction(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => {
      resolve();
    };
    transaction.onerror = () => {
      reject(transaction.error ?? new Error(ErrorMessages.UNKNOWN_ERROR));
    };
    transaction.onabort = () => {
      reject(transaction.error ?? new Error(ErrorMessages.UNKNOWN_ERROR));
    };
  });
}

export class RecordingRepository implements IRecordingRepository {
  async saveRecording(recording: Recording): Promise<void> {
    const db = await getDatabase();
    const tx = db.transaction(DB_STORES.RECORDINGS, 'readwrite');
    tx.objectStore(DB_STORES.RECORDINGS).put(recording);
    await runTransaction(tx);
  }

  async getRecording(id: string): Promise<Recording | null> {
    const db = await getDatabase();
    const tx = db.transaction(DB_STORES.RECORDINGS, 'readonly');
    const request = tx.objectStore(DB_STORES.RECORDINGS).get(id) as IDBRequest<Recording | undefined>;
    const result = await runRequest(request);
    return result ?? null;
  }

  async getAllRecordings(): Promise<RecordingMetadata[]> {
    const db = await getDatabase();
    const tx = db.transaction(DB_STORES.RECORDINGS, 'readonly');
    const store = tx.objectStore(DB_STORES.RECORDINGS);
    const index = store.index('createdAt');
    const request = index.getAll() as IDBRequest<Recording[]>;
    const recordings = await runRequest(request);
    return recordings.map(toMetadata).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async updateRecording(id: string, updates: Partial<RecordingMetadata>): Promise<void> {
    const existing = await this.getRecording(id);
    if (!existing) throw new Error(ErrorMessages.RECORDING_NOT_FOUND);

    await this.saveRecording({
      ...existing,
      ...updates,
      id: existing.id,
      updatedAt: new Date().toISOString(),
    });
  }

  async deleteRecording(id: string): Promise<void> {
    const db = await getDatabase();
    const tx = db.transaction(DB_STORES.RECORDINGS, 'readwrite');
    tx.objectStore(DB_STORES.RECORDINGS).delete(id);
    await runTransaction(tx);
  }

  async clearRecordings(): Promise<void> {
    const db = await getDatabase();
    const tx = db.transaction(DB_STORES.RECORDINGS, 'readwrite');
    tx.objectStore(DB_STORES.RECORDINGS).clear();
    await runTransaction(tx);
  }
}

export function createRecordingRepository(): IRecordingRepository {
  return new RecordingRepository();
}
