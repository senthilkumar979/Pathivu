import {
  ErrorView,
  IdleView,
  RecordingView,
  StartingView,
  TransferringView,
} from './PopupViews';
import { useExtensionState } from './useExtensionState';

export const Popup = () => {
  const {
    state,
    enableMic,
    setEnableMic,
    captureType,
    setCaptureType,
    isPreparing,
    startError,
    startRecording,
    cancelStart,
    stopRecording,
    pauseRecording,
    resumeRecording,
    dismissError,
    cancelTransfer,
    importUrl,
    isTransferStuck,
  } = useExtensionState();

  const renderContent = () => {
    if (state.state === 'error' && state.error) {
      return <ErrorView message={state.error} onDismiss={dismissError} />;
    }

    if (state.state === 'transferring' || state.state === 'stopping') {
      return (
        <TransferringView
          progress={state.transferProgress}
          step={state.transferStep}
          importUrl={importUrl}
          isStuck={isTransferStuck && (state.state === 'transferring' || state.state === 'stopping')}
          onCancel={cancelTransfer}
        />
      );
    }

    if (state.state === 'recording' || state.state === 'paused') {
      return (
        <RecordingView
          state={state}
          onPause={pauseRecording}
          onResume={resumeRecording}
          onStop={stopRecording}
        />
      );
    }

    if (isPreparing) {
      return <StartingView state={state.state} onCancel={cancelStart} />;
    }

    return (
      <IdleView
        enableMic={enableMic}
        captureType={captureType}
        startError={startError}
        onToggleMic={() => {
          setEnableMic(!enableMic);
        }}
        onCaptureTypeChange={setCaptureType}
        onStart={() => {
          void startRecording();
        }}
      />
    );
  };

  return (
    <div className="w-[360px] overflow-hidden bg-background">
      <header className="border-b border-border px-4 py-2.5">
        <h1 className="text-sm font-semibold tracking-tight text-foreground">Padivu</h1>
      </header>
      <main aria-live="polite">{renderContent()}</main>
    </div>
  );
};
