'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ErrorMessages, ImportMessageSource, ImportMessageType } from '@padivu/shared';
import type { CaptureType } from '@padivu/shared';
import { FileUp, Plug } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Card, CardBody } from '@/components/molecules/Card';
import { ConfirmDialog } from '@/components/molecules/ConfirmDialog';
import { ProgressBar } from '@/components/molecules/ProgressBar';
import { PageHeader } from '@/components/organisms/PageHeader';
import { VideoPlayer } from '@/components/organisms/VideoPlayer';
import { RecordingsLayout } from '@/components/templates/RecordingsLayout';
import { useSettings } from '@/contexts/SettingsContext';
import { useStorage } from '@/contexts/StorageContext';
import { useToast } from '@/contexts/ToastContext';
import { useObjectUrl } from '@/hooks/useObjectUrl';
import {
  createImportTitle,
  createPlaybackBlob,
  createRecordingFromBlob,
  getVideoMetadata,
  hasWebmHeader,
  isWebmFile,
} from '@/lib/recordingUtils';
import { generateThumbnail } from '@/storage';
import { isQuotaExceededError } from '@/storage/storageUtils';
import {
  isExtensionApiAvailable,
  requestTransferFromExtension,
  waitForExtensionBridge,
} from '@/lib/extensionBridge';

interface ImportPreview {
  blob: Blob;
  title: string;
  captureType?: CaptureType;
  source: 'extension' | 'file';
}

interface PadivuImportMessage {
  type: 'PADIVU_IMPORT';
  source?: string;
  blob?: Blob;
  buffer?: ArrayBuffer;
  mimeType?: string;
  byteLength?: number;
  metadata?: {
    title?: string;
    captureType?: CaptureType;
    duration?: number;
    fileSize?: number;
  };
}

interface PadivuImportProgressMessage {
  type: 'PADIVU_IMPORT_PROGRESS';
  source?: string;
  progress: number;
  receivedChunks: number;
  totalChunks: number;
}

const SAVE_STEPS = ['Generating thumbnail', 'Saving recording', 'Finishing up'] as const;

function extractImportBlob(message: PadivuImportMessage): Blob {
  if (message.buffer instanceof ArrayBuffer && message.byteLength && message.byteLength > 0) {
    if (message.buffer.byteLength !== message.byteLength) {
      throw new Error('Recording data corrupted during transfer');
    }

    return createPlaybackBlob(message.buffer, message.mimeType ?? 'video/webm');
  }

  if (message.blob instanceof Blob && message.blob.size > 0) {
    return message.blob;
  }

  throw new Error('Recording data is empty or invalid');
}

function isPadivuImportMessage(data: unknown): data is PadivuImportMessage {
  if (!data || typeof data !== 'object') return false;
  const record = data as Record<string, unknown>;
  const hasBlob = record.blob instanceof Blob;
  const hasBuffer =
    record.buffer instanceof ArrayBuffer &&
    typeof record.byteLength === 'number' &&
    record.byteLength > 0;

  return (
    record.type === 'PADIVU_IMPORT' &&
    (hasBlob || hasBuffer) &&
    record.source === ImportMessageSource.EXTENSION
  );
}

function isPadivuImportProgressMessage(data: unknown): data is PadivuImportProgressMessage {
  if (!data || typeof data !== 'object') return false;
  const record = data as Record<string, unknown>;
  return (
    record.type === 'PADIVU_IMPORT_PROGRESS' &&
    record.source === ImportMessageSource.EXTENSION &&
    typeof record.progress === 'number'
  );
}

export default function ImportRecordingPage() {
  const router = useRouter();
  const { settings } = useSettings();
  const { saveRecording } = useStorage();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasReceivedTransferRef = useRef(false);

  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStep, setSaveStep] = useState(0);
  const [isDiscardOpen, setIsDiscardOpen] = useState(false);
  const [isAwaitingExtension, setIsAwaitingExtension] = useState(true);
  const [transferProgress, setTransferProgress] = useState<number | null>(null);

  const previewUrl = useObjectUrl(preview?.blob ?? null);

  const clearPreview = useCallback(() => {
    setPreview(null);
    setSaveStep(0);
  }, []);

  const handleFile = useCallback(
    async (file: File) => {
      if (!isWebmFile(file)) {
        showToast({
          title: 'Unsupported file',
          description: 'Please select a WebM video file.',
          variant: 'error',
        });
        return;
      }

      const blob = new Blob([await file.arrayBuffer()], { type: file.type || 'video/webm' });
      setPreview({
        blob,
        title: createImportTitle(settings.titlePrefix),
        source: 'file',
      });
    },
    [settings.titlePrefix, showToast],
  );

  const handleExtensionImport = useCallback(
    async (message: PadivuImportMessage) => {
      try {
        const blob = extractImportBlob(message);

        if (!(await hasWebmHeader(blob))) {
          throw new Error('Recording file is not a valid WebM video');
        }

        setIsAwaitingExtension(false);
        hasReceivedTransferRef.current = true;
        setPreview({
          blob,
          title: message.metadata?.title ?? createImportTitle(settings.titlePrefix),
          captureType: message.metadata?.captureType,
          source: 'extension',
        });
        showToast({
          title: 'Recording received',
          description: 'Preview your recording, then save it to your library.',
          variant: 'success',
        });
      } catch (error) {
        setIsAwaitingExtension(false);
        showToast({
          title: 'Import failed',
          description: error instanceof Error ? error.message : ErrorMessages.UNKNOWN_ERROR,
          variant: 'error',
        });
      }
    },
    [settings.titlePrefix, showToast],
  );

  const handlePullTransfer = useCallback(
    async (extensionId: string) => {
      if (hasReceivedTransferRef.current) return;

      const result = await requestTransferFromExtension(extensionId, (progress) => {
        setIsAwaitingExtension(false);
        setTransferProgress(progress);
      });

      if (!(await hasWebmHeader(result.blob))) {
        throw new Error('Recording file is not a valid WebM video');
      }

      setTransferProgress(null);
      setIsAwaitingExtension(false);
      hasReceivedTransferRef.current = true;
      setPreview({
        blob: result.blob,
        title: result.metadata.title,
        captureType: result.metadata.captureType,
        source: 'extension',
      });
      showToast({
        title: 'Recording received',
        description: 'Preview your recording, then save it to your library.',
        variant: 'success',
      });
    },
    [settings.titlePrefix, showToast],
  );

  useEffect(() => {
    const postReady = () => {
      window.postMessage(
        {
          type: ImportMessageType.PADIVU_IMPORT_READY,
          source: ImportMessageSource.WEB,
        },
        window.location.origin,
      );
    };

    postReady();
    const readyInterval = window.setInterval(postReady, 1_000);
    document.addEventListener('visibilitychange', postReady);

    const onMessage = (event: MessageEvent) => {
      if (event.source !== window) return;
      if (event.origin !== window.location.origin) return;

      if (isPadivuImportProgressMessage(event.data)) {
        setIsAwaitingExtension(false);
        setTransferProgress(event.data.progress);
        return;
      }

      if (!isPadivuImportMessage(event.data)) return;
      setTransferProgress(null);
      hasReceivedTransferRef.current = true;
      void handleExtensionImport(event.data);
    };

    window.addEventListener('message', onMessage);

    const tryPullTransfer = async () => {
      if (hasReceivedTransferRef.current || !isExtensionApiAvailable()) return;

      try {
        const extensionId = await waitForExtensionBridge(2_000);
        await handlePullTransfer(extensionId);
      } catch {
        // Keep waiting for push delivery from the content script.
      }
    };

    void tryPullTransfer();
    const pullInterval = window.setInterval(() => {
      void tryPullTransfer();
    }, 2_000);

    return () => {
      window.clearInterval(readyInterval);
      window.clearInterval(pullInterval);
      document.removeEventListener('visibilitychange', postReady);
      window.removeEventListener('message', onMessage);
    };
  }, [handleExtensionImport, handlePullTransfer]);

  const handleSave = async () => {
    if (!preview) return;

    setIsSaving(true);
    setSaveStep(0);

    try {
      const thumbnail = await generateThumbnail(preview.blob);

      setSaveStep(1);
      const metadata = await getVideoMetadata(preview.blob);
      const recording = createRecordingFromBlob({
        blob: preview.blob,
        title: preview.title.trim() || createImportTitle(settings.titlePrefix),
        captureType: preview.captureType ?? settings.captureType,
        settings: {
          width: metadata.width,
          height: metadata.height,
          videoCodec: settings.videoCodec,
          audioCodec: settings.audioCodec,
          videoBitrate: settings.videoBitrate,
          audioBitrate: settings.audioBitrate,
          mimeType: settings.mimeType,
        },
        duration: metadata.duration,
        thumbnail,
      });

      await saveRecording(recording);
      setSaveStep(2);
      clearPreview();
      showToast({
        title: 'Recording saved',
        description: 'Your recording is now in the library.',
        variant: 'success',
      });
      router.push('/recordings');
    } catch (error) {
      const description = isQuotaExceededError(error)
        ? ErrorMessages.STORAGE_QUOTA_EXCEEDED
        : error instanceof Error
          ? error.message
          : ErrorMessages.UNKNOWN_ERROR;

      showToast({
        title: 'Import failed',
        description,
        variant: 'error',
      });
    } finally {
      setIsSaving(false);
      setSaveStep(0);
    }
  };

  const handleDiscard = () => {
    clearPreview();
    if (fileInputRef.current) fileInputRef.current.value = '';
    setIsDiscardOpen(false);
  };

  return (
    <RecordingsLayout>
      <PageHeader
        title="Import recording"
        subtitle="Receive from the Chrome extension or upload a WebM file"
      />

      {!preview ? (
        <div className="mx-auto max-w-xl space-y-4">
          {isAwaitingExtension && transferProgress === null && (
            <Card>
              <CardBody className="flex items-center gap-3 text-sm text-muted-foreground">
                <Plug size={18} className="shrink-0 text-accent" aria-hidden />
                <p>Waiting for a recording from the Padivu extension…</p>
              </CardBody>
            </Card>
          )}

          {transferProgress !== null && (
            <Card>
              <CardBody className="space-y-3">
                <p className="text-sm font-medium text-foreground">Receiving recording from extension</p>
                <ProgressBar
                  label="Transfer progress"
                  value={transferProgress}
                  max={100}
                  showValue
                />
              </CardBody>
            </Card>
          )}

          <Card>
            <CardBody className="space-y-6">
              <div
                role="button"
                tabIndex={0}
                aria-label="Drop a WebM file or browse files"
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => {
                  setIsDragging(false);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  setIsDragging(false);
                  const file = event.dataTransfer.files[0];
                  if (file) void handleFile(file);
                }}
                onClick={() => {
                  fileInputRef.current?.click();
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isDragging ? 'border-accent bg-accent/5' : 'border-border bg-muted/30'
                }`}
              >
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                  <FileUp size={28} className="text-muted-foreground" aria-hidden />
                </div>
                <p className="mb-1 font-medium text-foreground">Drop a WebM file here</p>
                <p className="text-sm text-muted-foreground">or click to browse your files</p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="video/webm,.webm"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void handleFile(file);
                }}
              />

              <Button
                variant="secondary"
                className="w-full"
                onClick={() => {
                  fileInputRef.current?.click();
                }}
              >
                Select file
              </Button>
            </CardBody>
          </Card>
        </div>
      ) : (
        <div className="mx-auto max-w-3xl space-y-6">
          {previewUrl && <VideoPlayer objectUrl={previewUrl} ariaLabel={`Preview of ${preview.title}`} />}
          <Card>
            <CardBody className="space-y-4">
              {preview.source === 'extension' && (
                <p className="text-sm text-muted-foreground">Received from the Padivu Chrome extension</p>
              )}
              <Input
                label="Title"
                value={preview.title}
                onChange={(event) => {
                  setPreview((current) =>
                    current ? { ...current, title: event.target.value } : current,
                  );
                }}
              />

              {isSaving && (
                <ProgressBar
                  label={SAVE_STEPS[saveStep] ?? 'Saving'}
                  value={saveStep + 1}
                  max={SAVE_STEPS.length}
                  showValue
                />
              )}

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  className="flex-1"
                  isLoading={isSaving}
                  onClick={() => {
                    void handleSave();
                  }}
                >
                  Save to library
                </Button>
                <Button
                  className="flex-1"
                  variant="ghost"
                  disabled={isSaving}
                  onClick={() => {
                    setIsDiscardOpen(true);
                  }}
                >
                  Discard
                </Button>
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={isDiscardOpen}
        onOpenChange={setIsDiscardOpen}
        title="Discard import?"
        description="The preview will be removed. This cannot be undone."
        confirmLabel="Discard"
        variant="danger"
        onConfirm={handleDiscard}
      />
    </RecordingsLayout>
  );
}
