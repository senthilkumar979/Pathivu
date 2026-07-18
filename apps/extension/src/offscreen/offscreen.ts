import { handleOffscreenMessage, initRecordingEngine } from './recordingEngine';
import type { ExtensionMessage } from '@/types/extension';

initRecordingEngine();

chrome.runtime.onMessage.addListener((message: ExtensionMessage) => {
  handleOffscreenMessage(message);
  return false;
});
