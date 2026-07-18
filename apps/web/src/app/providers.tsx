'use client';

import { RecordingProvider } from '@/contexts/RecordingContext';
import { SettingsProvider } from '@/contexts/SettingsContext';
import { StorageProvider } from '@/contexts/StorageContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/contexts/ToastContext';

export const Providers = ({ children }: { children: React.ReactNode }) => (
  <ThemeProvider>
    <ToastProvider>
      <SettingsProvider>
        <StorageProvider>
          <RecordingProvider>{children}</RecordingProvider>
        </StorageProvider>
      </SettingsProvider>
    </ToastProvider>
  </ThemeProvider>
);
