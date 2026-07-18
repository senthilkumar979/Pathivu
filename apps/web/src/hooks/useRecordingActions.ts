'use client';

import { useCallback, useState } from 'react';
import { ErrorMessages, type Recording, type RecordingMetadata } from '@padivu/shared';
import { useStorage } from '@/contexts/StorageContext';
import { useToast } from '@/contexts/ToastContext';
import { downloadRecordingBlob } from '@/lib/recordingUtils';

interface UseRecordingActionsResult {
  isLoading: boolean;
  isDeleting: boolean;
  isRenaming: boolean;
  loadRecording: (id: string) => Promise<Recording | null>;
  handleDownload: (id: string) => Promise<void>;
  handleRename: (id: string, title: string) => Promise<void>;
  handleDelete: (id: string) => Promise<void>;
}

export function useRecordingActions(): UseRecordingActionsResult {
  const { getRecording, updateRecording, deleteRecording } = useStorage();
  const { showToast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);

  const loadRecording = useCallback(
    async (id: string) => {
      setIsLoading(true);
      try {
        return await getRecording(id);
      } finally {
        setIsLoading(false);
      }
    },
    [getRecording],
  );

  const handleDownload = useCallback(
    async (id: string) => {
      try {
        const recording = await getRecording(id);
        if (!recording) {
          showToast({
            title: 'Download failed',
            description: ErrorMessages.RECORDING_NOT_FOUND,
            variant: 'error',
          });
          return;
        }
        downloadRecordingBlob(recording);
      } catch (error) {
        showToast({
          title: 'Download failed',
          description: error instanceof Error ? error.message : ErrorMessages.UNKNOWN_ERROR,
          variant: 'error',
        });
      }
    },
    [getRecording, showToast],
  );

  const handleRename = useCallback(
    async (id: string, title: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;

      setIsRenaming(true);
      try {
        await updateRecording(id, { title: trimmed } satisfies Partial<RecordingMetadata>);
      } finally {
        setIsRenaming(false);
      }
    },
    [updateRecording],
  );

  const handleDelete = useCallback(
    async (id: string) => {
      setIsDeleting(true);
      try {
        await deleteRecording(id);
      } finally {
        setIsDeleting(false);
      }
    },
    [deleteRecording],
  );

  return {
    isLoading,
    isDeleting,
    isRenaming,
    loadRecording,
    handleDownload,
    handleRename,
    handleDelete,
  };
}
