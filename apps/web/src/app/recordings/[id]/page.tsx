'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Download, Pencil, Trash2 } from 'lucide-react';
import { formatDate, formatDuration, formatFileSize, type Recording } from '@padivu/shared';
import { Button } from '@/components/atoms/Button';
import { Skeleton } from '@/components/atoms/Skeleton';
import { ConfirmDialog } from '@/components/molecules/ConfirmDialog';
import { RenameRecordingModal } from '@/components/molecules/RenameRecordingModal';
import { Card, CardBody } from '@/components/molecules/Card';
import { PageHeader } from '@/components/organisms/PageHeader';
import { VideoPlayer } from '@/components/organisms/VideoPlayer';
import { RecordingsLayout } from '@/components/templates/RecordingsLayout';
import { useRecording } from '@/contexts/RecordingContext';
import { useStorage } from '@/contexts/StorageContext';
import { useRecordingActions } from '@/hooks/useRecordingActions';
import { getResolutionLabel } from '@/lib/recordingUtils';

export default function RecordingDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { getRecording } = useStorage();
  const { setActiveRecordingId, clearActiveRecording } = useRecording();
  const { handleDownload, handleRename, handleDelete, isDeleting, isRenaming } = useRecordingActions();

  const [recording, setRecording] = useState<Recording | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const recordingId = params.id;

  const loadRecording = useCallback(async () => {
    setIsLoading(true);
    setNotFound(false);

    const result = await getRecording(recordingId);
    if (!result) {
      setNotFound(true);
      setRecording(null);
    } else {
      setRecording(result);
      setActiveRecordingId(result.id);
    }

    setIsLoading(false);
  }, [getRecording, recordingId, setActiveRecordingId]);

  useEffect(() => {
    void loadRecording();
    return () => {
      clearActiveRecording();
    };
  }, [loadRecording, clearActiveRecording]);

  const handleRenameSubmit = (title: string) => {
    void handleRename(recordingId, title).then(async () => {
      setIsRenameOpen(false);
      await loadRecording();
    });
  };

  const handleDeleteConfirm = () => {
    void handleDelete(recordingId).then(() => {
      setIsDeleteOpen(false);
      router.push('/recordings');
    });
  };

  if (isLoading) {
    return (
      <RecordingsLayout>
        <Skeleton className="mb-6 h-8 w-48" />
        <Skeleton className="mb-6 aspect-video w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </RecordingsLayout>
    );
  }

  if (notFound || !recording) {
    return (
      <RecordingsLayout>
        <div className="space-y-4 text-center">
          <h1 className="text-2xl font-semibold text-foreground">Recording not found</h1>
          <p className="text-muted-foreground">This recording may have been deleted or moved.</p>
          <Button asChild>
            <Link href="/recordings">Back to library</Link>
          </Button>
        </div>
      </RecordingsLayout>
    );
  }

  return (
    <RecordingsLayout>
      <PageHeader
        title={recording.title}
        subtitle={formatDate(recording.createdAt)}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/recordings" className="gap-2">
                <ArrowLeft size={16} aria-hidden />
                Back
              </Link>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                void handleDownload(recording.id);
              }}
            >
              <Download size={16} aria-hidden />
              Download
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setIsRenameOpen(true);
              }}
            >
              <Pencil size={16} aria-hidden />
              Rename
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                setIsDeleteOpen(true);
              }}
            >
              <Trash2 size={16} aria-hidden />
              Delete
            </Button>
          </div>
        }
      />

      <VideoPlayer blob={recording.blob} className="mb-6" />

      <Card>
        <CardBody className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetadataItem label="Duration" value={formatDuration(recording.duration)} />
          <MetadataItem label="File size" value={formatFileSize(recording.fileSize)} />
          <MetadataItem label="Resolution" value={getResolutionLabel(recording.settings)} />
          <MetadataItem label="Capture type" value={recording.captureType} />
        </CardBody>
      </Card>

      <RenameRecordingModal
        open={isRenameOpen}
        onOpenChange={setIsRenameOpen}
        initialTitle={recording.title}
        isLoading={isRenaming}
        onSubmit={handleRenameSubmit}
      />

      <ConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title="Delete recording?"
        description={`"${recording.title}" will be permanently removed from your library.`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
      />
    </RecordingsLayout>
  );
}

function MetadataItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-medium capitalize text-foreground">{value}</p>
    </div>
  );
}
