'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Upload } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { EmptyState } from '@/components/organisms/EmptyState';
import { PageHeader } from '@/components/organisms/PageHeader';
import { RecordingGrid } from '@/components/organisms/RecordingGrid';
import { StorageWarningBanner } from '@/components/molecules/StorageWarningBanner';
import { RecordingsLayout } from '@/components/templates/RecordingsLayout';
import { useRecording } from '@/contexts/RecordingContext';
import { useSettings } from '@/contexts/SettingsContext';
import { useStorage } from '@/contexts/StorageContext';
import { useRecordingActions } from '@/hooks/useRecordingActions';
import { getTotalStorageUsed, isStorageNearLimit } from '@/storage/storageUtils';
import { Video } from 'lucide-react';

export default function RecordingsPage() {
  const router = useRouter();
  const { recordings, isLoading } = useStorage();
  const { settings } = useSettings();
  const { setActiveRecordingId } = useRecording();
  const { handleDownload } = useRecordingActions();

  const usedBytes = getTotalStorageUsed(recordings);
  const showStorageWarning = isStorageNearLimit(usedBytes, settings.maxStorageWarningThreshold);

  const handlePlay = (id: string) => {
    setActiveRecordingId(id);
    router.push(`/recordings/${id}`);
  };

  return (
    <RecordingsLayout>
      <PageHeader
        title="Recordings"
        subtitle="Your local recording library"
        actions={
          <Button asChild variant="secondary" size="sm">
            <Link href="/recordings/import" className="gap-2">
              <Upload size={16} aria-hidden />
              Import
            </Link>
          </Button>
        }
      />

      {showStorageWarning && (
        <StorageWarningBanner usedBytes={usedBytes} thresholdBytes={settings.maxStorageWarningThreshold} />
      )}

      {isLoading ? (
        <RecordingGrid recordings={[]} isLoading onPlay={handlePlay} onDownload={(id) => { void handleDownload(id); }} />
      ) : recordings.length === 0 ? (
        <EmptyState
          icon={Video}
          title="No recordings yet"
          description="Install the Padivu Chrome extension to start capturing sessions, or import an existing WebM recording from your device."
          action={
            <Button asChild>
              <Link href="/recordings/import" className="gap-2">
                <Video size={16} aria-hidden />
                Import a recording
              </Link>
            </Button>
          }
        />
      ) : (
        <RecordingGrid
          recordings={recordings}
          isLoading={false}
          onPlay={handlePlay}
          onDownload={(id) => {
            void handleDownload(id);
          }}
        />
      )}
    </RecordingsLayout>
  );
}
