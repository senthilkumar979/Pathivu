'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { RecordingContextValue } from './RecordingContext.types';

const RecordingContext = createContext<RecordingContextValue | null>(null);

export const RecordingProvider = ({ children }: { children: React.ReactNode }) => {
  const [activeRecordingId, setActiveRecordingId] = useState<string | null>(null);

  const clearActiveRecording = useCallback(() => {
    setActiveRecordingId(null);
  }, []);

  const value = useMemo<RecordingContextValue>(
    () => ({
      status: 'idle',
      activeRecordingId,
      setActiveRecordingId,
      clearActiveRecording,
    }),
    [activeRecordingId, clearActiveRecording],
  );

  return <RecordingContext.Provider value={value}>{children}</RecordingContext.Provider>;
};

export function useRecording(): RecordingContextValue {
  const context = useContext(RecordingContext);
  if (!context) throw new Error('useRecording must be used within RecordingProvider');
  return context;
}
