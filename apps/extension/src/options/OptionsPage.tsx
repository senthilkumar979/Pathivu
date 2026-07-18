import { useEffect, useState } from 'react';
import {
  CAPTURE_TYPE_OPTIONS,
  DEFAULT_EXTENSION_SETTINGS,
  SETTINGS_STORAGE_KEY,
} from '@/constants/defaults';
import type { ExtensionSettings } from '@/types/extension';

export const OptionsPage = () => {
  const [settings, setSettings] = useState<ExtensionSettings>(DEFAULT_EXTENSION_SETTINGS);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    void chrome.storage.local.get(SETTINGS_STORAGE_KEY).then((result) => {
      const stored = result[SETTINGS_STORAGE_KEY] as ExtensionSettings | undefined;
      if (stored) setSettings({ ...DEFAULT_EXTENSION_SETTINGS, ...stored });
    });
  }, []);

  const handleSave = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    await chrome.storage.local.set({ [SETTINGS_STORAGE_KEY]: settings });
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
    }, 2000);
  };

  const update = <K extends keyof ExtensionSettings>(key: K, value: ExtensionSettings[K]) => {
    setSettings((current) => ({ ...current, [key]: value }));
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-lg px-6 py-10">
        <h1 className="mb-1 text-2xl font-semibold text-foreground">Padivu Settings</h1>
        <p className="mb-8 text-sm text-muted-foreground">Configure recording and transfer defaults</p>

        <form
          onSubmit={(event) => {
            void handleSave(event);
          }}
          className="space-y-6"
        >
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-foreground">Web app URL</span>
            <input
              type="url"
              value={settings.webAppUrl}
              onChange={(event) => {
                update('webAppUrl', event.target.value);
              }}
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground"
              required
            />
          </label>

          <fieldset className="space-y-3">
            <legend className="text-sm font-medium text-foreground">Capture source</legend>
            <p className="text-xs text-muted-foreground">
              Chrome always shows the capture picker. Your choice here influences the default
              selection only — you can still pick any tab, window, or screen in the picker.
            </p>
            <div className="space-y-2">
              {CAPTURE_TYPE_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className="flex cursor-pointer gap-3 rounded-lg border border-border bg-card px-4 py-3 transition hover:bg-muted"
                >
                  <input
                    type="radio"
                    name="captureType"
                    value={option.value}
                    checked={settings.captureType === option.value}
                    onChange={() => {
                      update('captureType', option.value);
                    }}
                    className="mt-0.5 h-4 w-4 accent-accent"
                  />
                  <span className="space-y-0.5">
                    <span className="block text-sm font-medium text-foreground">{option.label}</span>
                    <span className="block text-xs text-muted-foreground">{option.description}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <label className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3">
            <span className="text-sm font-medium text-foreground">Enable microphone by default</span>
            <input
              type="checkbox"
              checked={settings.enableMic}
              onChange={(event) => {
                update('enableMic', event.target.checked);
              }}
              className="h-4 w-4 accent-accent"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-foreground">Video bitrate (bps)</span>
            <input
              type="number"
              min={500_000}
              step={100_000}
              value={settings.videoBitrate}
              onChange={(event) => {
                update('videoBitrate', Number(event.target.value));
              }}
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-foreground">Audio bitrate (bps)</span>
            <input
              type="number"
              min={32_000}
              step={10_000}
              value={settings.audioBitrate}
              onChange={(event) => {
                update('audioBitrate', Number(event.target.value));
              }}
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground"
            />
          </label>

          <button
            type="submit"
            className="rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition hover:opacity-90"
          >
            {saved ? 'Saved!' : 'Save settings'}
          </button>
        </form>
      </div>
    </div>
  );
};
