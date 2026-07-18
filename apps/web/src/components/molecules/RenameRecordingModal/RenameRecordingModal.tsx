'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Modal } from '@/components/molecules/Modal';
import type { RenameRecordingModalProps } from './RenameRecordingModal.types';

export const RenameRecordingModal = ({
  open,
  onOpenChange,
  initialTitle,
  isLoading = false,
  onSubmit,
}: RenameRecordingModalProps) => {
  const [title, setTitle] = useState(initialTitle);

  useEffect(() => {
    if (open) setTitle(initialTitle);
  }, [open, initialTitle]);

  const handleSubmit = () => {
    const trimmed = title.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Rename recording"
      description="Choose a new title for this recording."
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => {
              onOpenChange(false);
            }}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button isLoading={isLoading} onClick={handleSubmit} disabled={!title.trim()}>
            Save
          </Button>
        </>
      }
    >
      <Input
        label="Title"
        value={title}
        onChange={(event) => {
          setTitle(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') handleSubmit();
        }}
        autoFocus
      />
    </Modal>
  );
};
