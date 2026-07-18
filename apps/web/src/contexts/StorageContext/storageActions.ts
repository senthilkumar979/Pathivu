import { ErrorMessages, type IRecordingRepository, type Recording, type RecordingMetadata } from '@padivu/shared';
import type { ToastContextValue } from '@/contexts/ToastContext/ToastContext.types';

function isQuotaExceededError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'QuotaExceededError';
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return ErrorMessages.UNKNOWN_ERROR;
}

interface StorageActionDeps {
  repository: IRecordingRepository;
  showToast: ToastContextValue['showToast'];
  setRecordings: (recordings: RecordingMetadata[]) => void;
  setError: (error: string | null) => void;
}

export async function refreshRecordingsList(
  repository: IRecordingRepository,
  setRecordings: (recordings: RecordingMetadata[]) => void,
): Promise<void> {
  const list = await repository.getAllRecordings();
  setRecordings(list);
}

export function createStorageActions({
  repository,
  showToast,
  setRecordings,
  setError,
}: StorageActionDeps) {
  const handleStorageError = (error: unknown, fallback: string) => {
    const message = isQuotaExceededError(error) ? ErrorMessages.STORAGE_QUOTA_EXCEEDED : getErrorMessage(error);
    setError(message);
    showToast({ title: 'Storage error', description: message, variant: 'error' });
    throw error instanceof Error ? error : new Error(fallback);
  };

  const refreshRecordings = async () => {
    try {
      setError(null);
      await refreshRecordingsList(repository, setRecordings);
    } catch (error) {
      handleStorageError(error, ErrorMessages.STORAGE_UNAVAILABLE);
    }
  };

  const saveRecording = async (recording: Recording) => {
    try {
      setError(null);
      await repository.saveRecording(recording);
      await refreshRecordingsList(repository, setRecordings);
      showToast({ title: 'Recording saved', variant: 'success' });
    } catch (error) {
      handleStorageError(error, ErrorMessages.UNKNOWN_ERROR);
    }
  };

  const getRecording = async (id: string) => {
    try {
      setError(null);
      return await repository.getRecording(id);
    } catch (error) {
      handleStorageError(error, ErrorMessages.UNKNOWN_ERROR);
      return null;
    }
  };

  const updateRecording = async (id: string, updates: Partial<RecordingMetadata>) => {
    try {
      setError(null);
      await repository.updateRecording(id, updates);
      await refreshRecordingsList(repository, setRecordings);
      showToast({ title: 'Recording updated', variant: 'success' });
    } catch (error) {
      handleStorageError(error, ErrorMessages.UNKNOWN_ERROR);
    }
  };

  const deleteRecording = async (id: string) => {
    try {
      setError(null);
      await repository.deleteRecording(id);
      await refreshRecordingsList(repository, setRecordings);
      showToast({ title: 'Recording deleted', variant: 'success' });
    } catch (error) {
      handleStorageError(error, ErrorMessages.UNKNOWN_ERROR);
    }
  };

  const clearRecordings = async () => {
    try {
      setError(null);
      await repository.clearRecordings();
      await refreshRecordingsList(repository, setRecordings);
      showToast({ title: 'All recordings cleared', variant: 'success' });
    } catch (error) {
      handleStorageError(error, ErrorMessages.UNKNOWN_ERROR);
    }
  };

  return { refreshRecordings, saveRecording, getRecording, updateRecording, deleteRecording, clearRecordings };
}
