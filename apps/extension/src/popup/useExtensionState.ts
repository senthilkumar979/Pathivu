import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CaptureType } from '@padivu/shared';
import { ErrorMessages } from '@padivu/shared';
import { DEFAULT_EXTENSION_SETTINGS, SETTINGS_STORAGE_KEY } from '@/constants/defaults';
import type { ExtensionPersistedState, ExtensionSettings } from '@/types/extension';
import { ExtensionMessageType } from '@/types/extension';
import { warmUpMicrophonePermission } from '@/services/microphoneService';

const EXTENSION_STATES = new Set([
  'idle',
  'starting',
  'waiting_for_picker',
  'recording',
  'paused',
  'stopping',
  'transferring',
  'error',
]);

function isExtensionPersistedState(value: unknown): value is ExtensionPersistedState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as ExtensionPersistedState;
  return EXTENSION_STATES.has(candidate.state);
}

export function useExtensionState() {
  const [state, setState] = useState<ExtensionPersistedState>({
    state: 'idle',
    session: null,
    error: null,
    warning: null,
    transferProgress: 0,
    transferStartedAt: null,
    transferStep: null,
  });
  const [enableMic, setEnableMic] = useState(DEFAULT_EXTENSION_SETTINGS.enableMic);
  const [captureType, setCaptureType] = useState<CaptureType>(DEFAULT_EXTENSION_SETTINGS.captureType);
  const [webAppUrl, setWebAppUrl] = useState(DEFAULT_EXTENSION_SETTINGS.webAppUrl);
  const [isTransferStuck, setIsTransferStuck] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const refreshState = useCallback(async () => {
    const response: unknown = await chrome.runtime.sendMessage({
      type: ExtensionMessageType.GET_STATE,
    });
    if (isExtensionPersistedState(response)) {
      setState(response);
    }
  }, []);

  const persistSettings = useCallback(
    async (partial: Partial<Pick<ExtensionSettings, 'enableMic' | 'captureType'>>) => {
      const result = await chrome.storage.local.get(SETTINGS_STORAGE_KEY);
      const stored = result[SETTINGS_STORAGE_KEY] as ExtensionSettings | undefined;
      const next = { ...DEFAULT_EXTENSION_SETTINGS, ...stored, ...partial };
      await chrome.storage.local.set({ [SETTINGS_STORAGE_KEY]: next });
    },
    [],
  );

  useEffect(() => {
    void chrome.storage.local.get(SETTINGS_STORAGE_KEY).then((result) => {
      const stored = result[SETTINGS_STORAGE_KEY] as ExtensionSettings | undefined;
      if (!stored) return;
      setEnableMic(stored.enableMic);
      setCaptureType(stored.captureType);
      setWebAppUrl(stored.webAppUrl);
    });

    void refreshState();

    const listener = (message: { type: string; payload?: ExtensionPersistedState }) => {
      if (message.type === ExtensionMessageType.STATE_UPDATE && message.payload) {
        setState(message.payload);
      }
    };

    chrome.runtime.onMessage.addListener(listener);
    return () => {
      chrome.runtime.onMessage.removeListener(listener);
    };
  }, [refreshState]);

  useEffect(() => {
    const isWaitingForTransfer =
      state.state === 'transferring' || state.state === 'stopping';

    if (!isWaitingForTransfer) {
      setIsTransferStuck(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setIsTransferStuck(true);
    }, 20_000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [state.state, state.transferStartedAt]);

  const importUrl = useMemo(
    () => `${webAppUrl.replace(/\/$/, '')}/recordings/import`,
    [webAppUrl],
  );

  const updateEnableMic = (next: boolean) => {
    setEnableMic(next);
    setStartError(null);
    void persistSettings({ enableMic: next });
    if (next) {
      void warmUpMicrophonePermission();
    }
  };

  const updateCaptureType = (next: CaptureType) => {
    setCaptureType(next);
    void persistSettings({ captureType: next });
  };

  const startRecording = async () => {
    setStartError(null);

    if (enableMic) {
      const micAccess = await warmUpMicrophonePermission();
      if (!micAccess.granted) {
        setStartError(micAccess.error ?? ErrorMessages.MIC_UNAVAILABLE);
        return;
      }
    }

    await chrome.runtime.sendMessage({
      type: ExtensionMessageType.START_RECORDING,
      payload: { enableMic, captureType },
    });
    window.close();
  };

  const cancelStart = () => {
    void chrome.runtime
      .sendMessage({ type: ExtensionMessageType.CANCEL_START })
      .then((response: unknown) => {
        if (isExtensionPersistedState(response)) {
          setState(response);
        }
      });
  };

  const stopRecording = () => {
    void chrome.runtime.sendMessage({ type: ExtensionMessageType.STOP_RECORDING });
  };

  const pauseRecording = () => {
    void chrome.runtime.sendMessage({ type: ExtensionMessageType.PAUSE_RECORDING });
  };

  const resumeRecording = () => {
    void chrome.runtime.sendMessage({ type: ExtensionMessageType.RESUME_RECORDING });
  };

  const dismissError = () => {
    void chrome.runtime
      .sendMessage({ type: ExtensionMessageType.RESET_STATE })
      .then((response: unknown) => {
        if (isExtensionPersistedState(response)) {
          setState(response);
        }
      });
  };

  const cancelTransfer = () => {
    void chrome.runtime
      .sendMessage({ type: ExtensionMessageType.CANCEL_TRANSFER })
      .then((response: unknown) => {
        if (isExtensionPersistedState(response)) {
          setState(response);
        }
      });
  };

  const isPreparing =
    state.state === 'starting' || state.state === 'waiting_for_picker';

  return {
    state,
    enableMic,
    setEnableMic: updateEnableMic,
    captureType,
    setCaptureType: updateCaptureType,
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
  };
}
