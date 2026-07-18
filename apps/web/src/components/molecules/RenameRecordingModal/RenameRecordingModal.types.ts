export interface RenameRecordingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTitle: string;
  isLoading?: boolean;
  onSubmit: (title: string) => void;
}
