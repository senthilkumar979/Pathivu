import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_RECORDING_SETTINGS } from '@padivu/shared';
import type { Recording } from '@padivu/shared';
import { deleteDatabase } from '../indexedDbClient';
import { RecordingRepository } from '../recordingRepository';

function createTestRecording(overrides: Partial<Recording> = {}): Recording {
  const now = new Date().toISOString();
  return {
    id: overrides.id ?? crypto.randomUUID(),
    title: overrides.title ?? 'Test Recording',
    status: overrides.status ?? 'completed',
    captureType: overrides.captureType ?? 'tab',
    settings: overrides.settings ?? DEFAULT_RECORDING_SETTINGS,
    duration: overrides.duration ?? 60,
    fileSize: overrides.fileSize ?? 1024,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
    blob: overrides.blob ?? new Blob(['video-data'], { type: 'video/webm' }),
  };
}

describe('RecordingRepository', () => {
  let repository: RecordingRepository;

  beforeEach(async () => {
    await deleteDatabase();
    repository = new RecordingRepository();
  });

  it('saves and retrieves a recording with blob', async () => {
    const recording = createTestRecording({ id: 'rec-1' });
    await repository.saveRecording(recording);

    const result = await repository.getRecording('rec-1');
    expect(result).not.toBeNull();
    expect(result?.blob).toBeDefined();
    expect(result?.title).toBe('Test Recording');
  });

  it('returns null for missing recordings', async () => {
    const result = await repository.getRecording('missing');
    expect(result).toBeNull();
  });

  it('lists recordings without blob metadata', async () => {
    await repository.saveRecording(createTestRecording({ id: 'a', createdAt: '2025-01-02T00:00:00.000Z' }));
    await repository.saveRecording(createTestRecording({ id: 'b', createdAt: '2025-01-03T00:00:00.000Z' }));

    const list = await repository.getAllRecordings();
    expect(list).toHaveLength(2);
    expect(list[0]?.id).toBe('b');
    expect(list[1]?.id).toBe('a');
    expect(list.every((item) => !('blob' in item))).toBe(true);
  });

  it('applies partial updates and refreshes updatedAt', async () => {
    const recording = createTestRecording({
      id: 'rec-update',
      title: 'Original',
      updatedAt: '2020-01-01T00:00:00.000Z',
    });
    await repository.saveRecording(recording);

    await repository.updateRecording('rec-update', { title: 'Updated Title', duration: 120 });

    const updated = await repository.getRecording('rec-update');
    expect(updated?.title).toBe('Updated Title');
    expect(updated?.duration).toBe(120);
    expect(updated?.blob).toBeDefined();
    expect(updated?.updatedAt).not.toBe(recording.updatedAt);
  });

  it('throws when updating a missing recording', async () => {
    await expect(repository.updateRecording('missing', { title: 'Nope' })).rejects.toThrow(
      'Recording not found',
    );
  });

  it('deletes a recording', async () => {
    await repository.saveRecording(createTestRecording({ id: 'rec-delete' }));
    await repository.deleteRecording('rec-delete');

    const result = await repository.getRecording('rec-delete');
    expect(result).toBeNull();
  });

  it('clears all recordings', async () => {
    await repository.saveRecording(createTestRecording({ id: 'one' }));
    await repository.saveRecording(createTestRecording({ id: 'two' }));
    await repository.clearRecordings();

    const list = await repository.getAllRecordings();
    expect(list).toHaveLength(0);
  });
});
