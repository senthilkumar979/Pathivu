import { Mic, MicOff, Monitor, Pause, Play, Square, AppWindow } from 'lucide-react';
import type { CaptureType } from '@padivu/shared';
import { formatDuration } from '@padivu/shared';
import type { ExtensionPersistedState, ExtensionState } from '@/types/extension';

const POPUP_CAPTURE_OPTIONS: { value: CaptureType; label: string; icon: typeof Monitor }[] = [
  { value: 'tab', label: 'Tab', icon: Monitor },
  { value: 'window', label: 'Window', icon: AppWindow },
];

const STATUS_LABELS: Record<ExtensionState, string> = {
  idle: 'Ready',
  starting: 'Starting',
  waiting_for_picker: 'Waiting for picker',
  recording: 'Recording',
  paused: 'Paused',
  stopping: 'Stopping',
  transferring: 'Transferring',
  error: 'Error',
};

interface CaptureTypeSelectorProps {
  captureType: CaptureType;
  onChange: (value: CaptureType) => void;
  disabled?: boolean;
}

export const CaptureTypeSelector = ({
  captureType,
  onChange,
  disabled = false,
}: CaptureTypeSelectorProps) => (
  <div className="space-y-2">
    <span className="text-sm font-medium text-foreground">Capture source</span>
    <div
      className="grid grid-cols-2 gap-2"
      role="group"
      aria-label="Capture source"
    >
      {POPUP_CAPTURE_OPTIONS.map((option) => {
        const Icon = option.icon;
        const isSelected = captureType === option.value;

        return (
          <button
            key={option.value}
            type="button"
            disabled={disabled}
            aria-pressed={isSelected}
            onClick={() => {
              onChange(option.value);
            }}
            className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 ${
              isSelected
                ? 'border-accent bg-accent/10 text-accent'
                : 'border-border bg-card text-muted-foreground hover:bg-muted'
            }`}
          >
            <Icon size={16} />
            {option.label}
          </button>
        );
      })}
    </div>
    <p className="text-xs text-muted-foreground">
      Chrome will show a picker — choose any tab, window, or screen.
    </p>
  </div>
);

interface RecordingViewProps {
  state: ExtensionPersistedState;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
}

export const RecordingView = ({ state, onPause, onResume, onStop }: RecordingViewProps) => {
  const elapsed = state.session?.elapsedSeconds ?? 0;
  const isPaused = state.state === 'paused';

  return (
    <div className="flex flex-col gap-4 p-4">
      {state.warning && (
        <div
          role="status"
          className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning"
        >
          {state.warning}
        </div>
      )}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${isPaused ? 'bg-warning' : 'animate-pulse-dot bg-destructive'}`}
          />
          <span className="text-sm font-medium text-muted-foreground">
            {STATUS_LABELS[state.state]}
          </span>
        </div>
        <span className="font-mono text-2xl font-semibold tracking-tight text-foreground">
          {formatDuration(elapsed)}
        </span>
      </div>

      <div className="flex gap-2">
        {isPaused ? (
          <button
            type="button"
            onClick={onResume}
            aria-label="Resume recording"
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Play size={16} />
            Resume
          </button>
        ) : (
          <button
            type="button"
            onClick={onPause}
            aria-label="Pause recording"
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-secondary px-4 py-2.5 text-sm font-medium text-secondary-foreground transition hover:bg-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Pause size={16} />
            Pause
          </button>
        )}
        <button
          type="button"
          onClick={onStop}
          aria-label="Stop recording"
          className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-destructive px-4 py-2.5 text-sm font-medium text-destructive-foreground transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Square size={16} />
          Stop
        </button>
      </div>
    </div>
  );
};

interface StartingViewProps {
  state: ExtensionState;
  onCancel: () => void;
}

export const StartingView = ({ state, onCancel }: StartingViewProps) => {
  const isWaitingForPicker = state === 'waiting_for_picker';

  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="rounded-lg border border-border bg-card p-4 text-center">
        <p className="text-base font-semibold text-foreground">
          {isWaitingForPicker ? 'Waiting for screen selection…' : 'Starting capture…'}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          {isWaitingForPicker
            ? 'Look for the Chrome share dialog and choose a tab, window, or screen.'
            : 'Preparing the recording engine…'}
        </p>
      </div>

      <button
        type="button"
        onClick={onCancel}
        aria-label="Cancel recording start"
        className="rounded-lg bg-secondary px-4 py-2.5 text-sm font-medium text-secondary-foreground transition hover:bg-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Cancel
      </button>
    </div>
  );
};

interface IdleViewProps {
  enableMic: boolean;
  captureType: CaptureType;
  startError: string | null;
  onToggleMic: () => void;
  onCaptureTypeChange: (value: CaptureType) => void;
  onStart: () => void;
}

export const IdleView = ({
  enableMic,
  captureType,
  startError,
  onToggleMic,
  onCaptureTypeChange,
  onStart,
}: IdleViewProps) => (
  <div className="flex flex-col gap-4 p-4">
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-lg font-bold text-accent">
        P
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">Ready to record</p>
        <p className="text-xs text-muted-foreground">Capture your browser session locally</p>
      </div>
    </div>

    <CaptureTypeSelector captureType={captureType} onChange={onCaptureTypeChange} />

    <button
      type="button"
      onClick={onToggleMic}
      aria-label={enableMic ? 'Disable microphone' : 'Enable microphone'}
      aria-pressed={enableMic}
      className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 text-sm transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="font-medium text-foreground">Microphone</span>
      <span className="flex items-center gap-2 text-muted-foreground">
        <span className="text-xs font-medium">{enableMic ? 'On' : 'Off'}</span>
        {enableMic ? <Mic size={16} className="text-accent" /> : <MicOff size={16} />}
      </span>
    </button>

    {startError ? (
      <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
        {startError}
      </p>
    ) : null}

    <p className="text-xs text-muted-foreground">
      Tab audio comes from the Chrome share dialog. Microphone uses the toggle above.
    </p>

    <button
      type="button"
      onClick={onStart}
      aria-label="Start recording"
      className="rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      Start Recording
    </button>

    <a
      href={chrome.runtime.getURL('src/options/index.html')}
      target="_blank"
      rel="noreferrer"
      className="text-center text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
    >
      More settings
    </a>
  </div>
);

interface TransferringViewProps {
  progress: number;
  step: string | null;
  importUrl: string;
  isStuck: boolean;
  onCancel: () => void;
}

export const TransferringView = ({
  progress,
  step,
  importUrl,
  isStuck,
  onCancel,
}: TransferringViewProps) => (
  <div className="flex flex-col gap-4 p-4">
    <div className="text-center">
      <p className="text-base font-semibold text-foreground">Transferring recording</p>
      <p className="text-sm text-muted-foreground">Sending to Padivu web app…</p>
    </div>
    <div
      className="h-2 overflow-hidden rounded-full bg-muted"
      role="progressbar"
      aria-valuenow={progress}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Transfer progress"
    >
      <div
        className="h-full rounded-full bg-accent transition-all duration-300"
        style={{ width: `${progress}%` }}
      />
    </div>
    <p className="text-center text-sm font-medium text-muted-foreground">{progress}%</p>
    {step && (
      <p className="text-center text-xs text-muted-foreground" aria-live="polite">
        {step}
      </p>
    )}
    {isStuck && (
      <div
        role="status"
        className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning"
      >
        Transfer is taking longer than expected. Try opening{' '}
        <a href={importUrl} target="_blank" rel="noreferrer" className="underline">
          {importUrl}
        </a>{' '}
        manually, or cancel and retry.
      </div>
    )}
    <button
      type="button"
      onClick={onCancel}
      aria-label="Cancel transfer"
      className="rounded-lg bg-secondary px-4 py-2.5 text-sm font-medium text-secondary-foreground transition hover:bg-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      Cancel transfer
    </button>
  </div>
);

interface ErrorViewProps {
  message: string;
  onDismiss: () => void;
}

export const ErrorView = ({ message, onDismiss }: ErrorViewProps) => (
  <div className="flex flex-col gap-4 p-4">
    <div
      role="alert"
      aria-live="assertive"
      className="rounded-lg border border-destructive/20 bg-destructive/5 p-4"
    >
      <p className="text-sm font-medium text-destructive">Recording error</p>
      <p className="mt-1 text-sm text-muted-foreground">{message}</p>
    </div>
    <button
      type="button"
      onClick={onDismiss}
      aria-label="Dismiss error"
      className="rounded-lg bg-secondary px-4 py-2.5 text-sm font-medium text-secondary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      Dismiss
    </button>
  </div>
);
