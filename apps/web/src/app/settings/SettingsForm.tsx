'use client';

import { useEffect, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import type { CaptureType } from '@padivu/shared';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Card, CardBody, CardHeader } from '@/components/molecules/Card';
import { ConfirmDialog } from '@/components/molecules/ConfirmDialog';
import { useSettings } from '@/contexts/SettingsContext';
import { useToast } from '@/contexts/ToastContext';
import type { ThemeMode } from '@/lib/theme';
import {
  formStateToSettings,
  settingsToFormState,
  validateSettingsForm,
  type SettingsFormState,
} from './settingsFormState';
import { SettingsField, SettingsToggleField, settingsSelectClassName } from './settingsFields';

export const SettingsForm = () => {
  const { settings, updateSettings, resetSettings } = useSettings();
  const { showToast } = useToast();
  const [form, setForm] = useState<SettingsFormState>(() => settingsToFormState(settings));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isResetOpen, setIsResetOpen] = useState(false);

  useEffect(() => {
    setForm(settingsToFormState(settings));
  }, [settings]);

  const updateField = <K extends keyof SettingsFormState>(key: K, value: SettingsFormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      Reflect.deleteProperty(next, key);
      return next;
    });
  };

  const handleSave = () => {
    const validationErrors = validateSettingsForm(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    updateSettings(formStateToSettings(form));
    showToast({ title: 'Settings saved', description: 'Your preferences have been updated.', variant: 'success' });
  };

  const handleReset = () => {
    resetSettings();
    setIsResetOpen(false);
    showToast({ title: 'Settings reset', description: 'Defaults restored.', variant: 'success' });
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="font-semibold text-foreground">Recording defaults</h2>
            <p className="text-sm text-muted-foreground">Defaults used for new recordings and imports</p>
          </CardHeader>
          <CardBody className="space-y-4">
            <Input
              label="Default title prefix"
              value={form.titlePrefix}
              error={errors.titlePrefix}
              onChange={(event) => {
                updateField('titlePrefix', event.target.value);
              }}
            />
            <SettingsField label="Preferred capture type">
              <select
                value={form.captureType}
                onChange={(event) => {
                  updateField('captureType', event.target.value as CaptureType);
                }}
                className={settingsSelectClassName}
              >
                <option value="tab">Chrome tab</option>
                <option value="window">Browser window</option>
                <option value="screen">Entire screen</option>
              </select>
              <p className="text-xs text-muted-foreground">
                Used as the default for imports. In the extension, this pre-selects tab or browser
                window in Chrome&apos;s capture picker.
              </p>
            </SettingsField>
            <SettingsToggleField
              label="Enable microphone by default"
              checked={form.enableMic}
              onChange={(checked) => {
                updateField('enableMic', checked);
              }}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="font-semibold text-foreground">Quality</h2>
            <p className="text-sm text-muted-foreground">Bitrate settings for future captures</p>
          </CardHeader>
          <CardBody className="space-y-4">
            <Input
              label="Video bitrate (bps)"
              type="number"
              min={100_000}
              value={form.videoBitrate}
              error={errors.videoBitrate}
              hint={`≈ ${(Number(form.videoBitrate || 0) / 1_000_000).toFixed(1)} Mbps`}
              onChange={(event) => {
                updateField('videoBitrate', event.target.value);
              }}
            />
            <Input
              label="Audio bitrate (bps)"
              type="number"
              min={32_000}
              value={form.audioBitrate}
              error={errors.audioBitrate}
              hint={`≈ ${(Number(form.audioBitrate || 0) / 1000).toFixed(0)} kbps`}
              onChange={(event) => {
                updateField('audioBitrate', event.target.value);
              }}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="font-semibold text-foreground">Appearance</h2>
            <p className="text-sm text-muted-foreground">Theme and display preferences</p>
          </CardHeader>
          <CardBody className="space-y-4">
            <SettingsField label="Theme preference">
              <select
                value={form.themePreference}
                onChange={(event) => {
                  updateField('themePreference', event.target.value as ThemeMode);
                }}
                className={settingsSelectClassName}
              >
                <option value="system">System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </SettingsField>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="font-semibold text-foreground">Storage</h2>
            <p className="text-sm text-muted-foreground">Local library warning threshold</p>
          </CardHeader>
          <CardBody className="space-y-4">
            <Input
              label="Max storage warning (MB)"
              type="number"
              min={1}
              value={form.maxStorageMb}
              error={errors.maxStorageMb}
              hint="Show a warning banner when library usage exceeds this amount"
              onChange={(event) => {
                updateField('maxStorageMb', event.target.value);
              }}
            />
          </CardBody>
        </Card>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        <Button
          variant="ghost"
          leftIcon={<RotateCcw size={16} aria-hidden />}
          onClick={() => {
            setIsResetOpen(true);
          }}
        >
          Reset defaults
        </Button>
        <Button leftIcon={<Save size={16} aria-hidden />} onClick={handleSave}>
          Save settings
        </Button>
      </div>

      <ConfirmDialog
        open={isResetOpen}
        onOpenChange={setIsResetOpen}
        title="Reset settings?"
        description="All preferences will return to their default values."
        confirmLabel="Reset"
        variant="danger"
        onConfirm={handleReset}
      />
    </div>
  );
};
