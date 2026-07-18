'use client';

import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ErrorMessages, type IRecordingRepository, type RecordingMetadata } from '@padivu/shared';
import { useToast } from '@/contexts/ToastContext';
import { createRecordingRepository } from '@/storage';
import type { StorageContextValue } from './StorageContext.types';
import { createStorageActions } from './storageActions';

const StorageContext = createContext<StorageContextValue | null>(null);

export const StorageProvider = ({ children }: { children: React.ReactNode }) => {
  const { showToast } = useToast();
  const repositoryRef = useRef<IRecordingRepository | null>(null);
  const [recordings, setRecordings] = useState<RecordingMetadata[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const initialize = async () => {
      try {
        const repository = createRecordingRepository();
        repositoryRef.current = repository;
        const list = await repository.getAllRecordings();
        if (isMounted) {
          setRecordings(list);
          setError(null);
        }
      } catch (initError) {
        if (isMounted) {
          const message =
            initError instanceof Error ? initError.message : ErrorMessages.STORAGE_UNAVAILABLE;
          setError(message);
          showToast({ title: 'Storage unavailable', description: message, variant: 'error' });
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    void initialize();

    return () => {
      isMounted = false;
    };
  }, [showToast]);

  const actions = useMemo(() => {
    if (!repositoryRef.current) {
      const unavailable = () => Promise.reject(new Error(ErrorMessages.STORAGE_UNAVAILABLE));
      return {
        refreshRecordings: unavailable,
        saveRecording: unavailable,
        getRecording: () => Promise.resolve(null),
        updateRecording: unavailable,
        deleteRecording: unavailable,
        clearRecordings: unavailable,
      };
    }

    return createStorageActions({
      repository: repositoryRef.current,
      showToast,
      setRecordings,
      setError,
    });
  }, [isLoading, showToast]);

  const value = useMemo<StorageContextValue>(
    () => ({
      recordings,
      isLoading,
      error,
      ...actions,
    }),
    [recordings, isLoading, error, actions],
  );

  return <StorageContext.Provider value={value}>{children}</StorageContext.Provider>;
};

export function useStorage(): StorageContextValue {
  const context = useContext(StorageContext);
  if (!context) throw new Error('useStorage must be used within StorageProvider');
  return context;
}
