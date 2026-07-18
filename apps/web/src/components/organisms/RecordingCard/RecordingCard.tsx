'use client';

import { useState } from 'react';
import { Download, MoreVertical, Pencil, Play, Trash2, Video } from 'lucide-react';
import { formatDate, formatDuration, formatFileSize } from '@padivu/shared';
import { Button } from '@/components/atoms/Button';
import { ConfirmDialog } from '@/components/molecules/ConfirmDialog';
import { Dropdown } from '@/components/molecules/Dropdown';
import { Card, CardBody } from '@/components/molecules/Card';
import { RenameRecordingModal } from '@/components/molecules/RenameRecordingModal';
import { useRecordingActions } from '@/hooks/useRecordingActions';
import { getResolutionLabel } from '@/lib/recordingUtils';
import type { RecordingCardProps } from './RecordingCard.types';

export const RecordingCard = ({ recording, onPlay, onDownload }: RecordingCardProps) => {
  const { isDeleting, isRenaming, handleRename, handleDelete } = useRecordingActions();
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const handleRenameSubmit = (title: string) => {
    void handleRename(recording.id, title).then(() => {
      setIsRenameOpen(false);
    });
  };

  const handleDeleteConfirm = () => {
    void handleDelete(recording.id).then(() => {
      setIsDeleteOpen(false);
    });
  };

  return (
    <>
      <Card className="overflow-hidden">
        <button
          type="button"
          onClick={() => {
            onPlay(recording.id);
          }}
          className="group relative block aspect-video w-full overflow-hidden bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-label={`Play ${recording.title}`}
        >
          {recording.thumbnail ? (
            <div
              role="img"
              aria-label=""
              className="h-full w-full bg-cover bg-center transition-transform duration-200 group-hover:scale-[1.02]"
              style={{ backgroundImage: `url(${recording.thumbnail})` }}
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <Video size={32} className="text-muted-foreground" aria-hidden />
            </div>
          )}
          <span className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/30">
            <span className="rounded-full bg-black/60 p-3 opacity-0 transition-opacity group-hover:opacity-100">
              <Play size={20} className="text-white" aria-hidden />
            </span>
          </span>
          <span className="absolute bottom-2 right-2 rounded-md bg-black/70 px-2 py-0.5 text-xs text-white">
            {formatDuration(recording.duration)}
          </span>
        </button>

        <CardBody className="space-y-3 p-4">
          <div className="space-y-1">
            <h3 className="truncate font-medium text-foreground" title={recording.title}>
              {recording.title}
            </h3>
            <p className="text-xs text-muted-foreground">{formatDate(recording.createdAt)}</p>
          </div>

          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span>{formatFileSize(recording.fileSize)}</span>
            <span>{getResolutionLabel(recording.settings)}</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              className="flex-1"
              onClick={() => {
                onPlay(recording.id);
              }}
            >
              <Play size={14} aria-hidden />
              Play
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                onDownload(recording.id);
              }}
              aria-label="Download"
            >
              <Download size={14} aria-hidden />
            </Button>
            <Dropdown
              label={`Actions for ${recording.title}`}
              trigger={
                <Button size="sm" variant="ghost" aria-label={`More actions for ${recording.title}`}>
                  <MoreVertical size={14} aria-hidden />
                </Button>
              }
              items={[
                {
                  label: 'Rename',
                  icon: <Pencil size={14} aria-hidden />,
                  onSelect: () => {
                    setIsRenameOpen(true);
                  },
                },
                {
                  label: 'Delete',
                  icon: <Trash2 size={14} aria-hidden />,
                  destructive: true,
                  onSelect: () => {
                    setIsDeleteOpen(true);
                  },
                },
              ]}
            />
          </div>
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
    </>
  );
};
