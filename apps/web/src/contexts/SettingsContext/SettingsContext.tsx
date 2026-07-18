'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { THEME_STORAGE_KEY, applyTheme } from '@/lib/theme';
import type { SettingsContextValue } from './SettingsContext.types';
import { DEFAULT_APP_SETTINGS } from './SettingsContext.types';
import { loadSettingsFromStorage, saveSettingsToStorage } from './settingsStorage';

const SettingsContext = createContext<SettingsContextValue | null>(null);

export const SettingsProvider = ({ children }: { children: React.ReactNode }) => {
  const [settings, setSettings] = useState(DEFAULT_APP_SETTINGS);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    const stored = loadSettingsFromStorage();
    setSettings(stored);
    localStorage.setItem(THEME_STORAGE_KEY, stored.themePreference);
    applyTheme(stored.themePreference);
    setIsHydrated(true);
  }, []);

  const updateSettings = useCallback((partial: Partial<typeof DEFAULT_APP_SETTINGS>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      saveSettingsToStorage(next);

      if (partial.themePreference) {
        localStorage.setItem(THEME_STORAGE_KEY, partial.themePreference);
        applyTheme(partial.themePreference);
      }

      return next;
    });
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_APP_SETTINGS);
    saveSettingsToStorage(DEFAULT_APP_SETTINGS);
    localStorage.setItem(THEME_STORAGE_KEY, DEFAULT_APP_SETTINGS.themePreference);
    applyTheme(DEFAULT_APP_SETTINGS.themePreference);
  }, []);

  const value = useMemo(
    () => ({ settings: isHydrated ? settings : DEFAULT_APP_SETTINGS, updateSettings, resetSettings }),
    [isHydrated, settings, updateSettings, resetSettings],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
};

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings must be used within SettingsProvider');
  return context;
}
