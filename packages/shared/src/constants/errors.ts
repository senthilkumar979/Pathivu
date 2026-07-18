export const ErrorMessages = {
  RECORDING_NOT_FOUND: 'Recording not found. It may have been deleted.',
  RECORDING_IN_PROGRESS: 'A recording is already in progress. Stop it before starting a new one.',
  PERMISSION_DENIED: 'Screen capture permission was denied. Please allow access and try again.',
  CAPTURE_CANCELLED: 'Screen capture was cancelled. Select a source in the picker to start recording.',
  CAPTURE_NOT_READABLE: 'The selected capture source is unavailable. Choose a different tab, window, or screen.',
  CAPTURE_OVERCONSTRAINED: 'The selected capture source does not match your recording settings. Try another option.',
  CAPTURE_TIMEOUT:
    'Capture timed out — did you select a screen in the picker? Look for the Chrome share dialog and choose a tab, window, or screen.',
  OFFSCREEN_UNAVAILABLE: 'Recording engine failed to start. Reload the extension and try again.',
  CAPTURE_FAILED: 'Failed to start screen capture. Please try again.',
  MIC_UNAVAILABLE: 'Microphone is unavailable. Recording will continue without mic audio.',
  MIC_DENIED:
    'Microphone permission was denied. Allow microphone access for Padivu in Chrome settings, or turn off the mic toggle.',
  TAB_AUDIO_MISSING:
    'No tab audio was captured. In the Chrome share dialog, enable "Share tab audio" (or "Share system audio").',
  MEDIA_RECORDER_ERROR: 'An error occurred while recording. Your session may be incomplete.',
  STORAGE_QUOTA_EXCEEDED: 'Storage is full. Delete old recordings to free up space.',
  STORAGE_UNAVAILABLE: 'Local storage is unavailable. Check your browser settings.',
  INVALID_RECORDING_DATA: 'The recording data is corrupted or invalid.',
  EXTENSION_NOT_CONNECTED: 'Extension is not connected. Make sure it is installed and enabled.',
  WEB_APP_NOT_CONNECTED: 'Web app is not connected. Open Padivu in your browser.',
  WEB_APP_PAGE_NOT_READY:
    'Padivu import page is not ready. Open /recordings/import and try again.',
  CONTENT_SCRIPT_UNAVAILABLE:
    'Could not connect to the Padivu web app page. Reload the tab and try again.',
  TRANSFER_TIMEOUT:
    'Transfer timed out after 2 minutes. The recording was saved as a download instead.',
  TRANSFER_INTERRUPTED:
    'Transfer was interrupted. Reload the extension and try again, or open the import page manually.',
  TRANSFER_FAILED: 'Failed to transfer recording data between extension and web app.',
  UNSUPPORTED_BROWSER: 'Your browser does not support screen recording. Use Chrome 94 or later.',
  CODEC_NOT_SUPPORTED: 'Your browser does not support the required video codec.',
  UNKNOWN_ERROR: 'An unexpected error occurred. Please try again.',
} as const;

export type ErrorMessageKey = keyof typeof ErrorMessages;
