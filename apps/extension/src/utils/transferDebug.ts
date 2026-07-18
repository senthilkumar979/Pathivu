const TRANSFER_DEBUG_KEY = 'padivu-transfer-debug';
const MAX_LOG_ENTRIES = 40;

export interface TransferDebugEntry {
  step: string;
  detail?: string;
  timestamp: number;
}

export async function logTransferStep(step: string, detail?: string): Promise<void> {
  const entry: TransferDebugEntry = {
    step,
    detail,
    timestamp: Date.now(),
  };

  console.info(`[Padivu transfer] ${step}${detail ? ` — ${detail}` : ''}`);

  try {
    const result = await chrome.storage.session.get(TRANSFER_DEBUG_KEY);
    const existing = (result[TRANSFER_DEBUG_KEY] as TransferDebugEntry[] | undefined) ?? [];
    const next = [...existing, entry].slice(-MAX_LOG_ENTRIES);
    await chrome.storage.session.set({ [TRANSFER_DEBUG_KEY]: next });
  } catch {
    // Session storage may be unavailable in some contexts.
  }
}

export async function clearTransferDebugLog(): Promise<void> {
  try {
    await chrome.storage.session.remove(TRANSFER_DEBUG_KEY);
  } catch {
    // ignore
  }
}

export async function getTransferDebugLog(): Promise<TransferDebugEntry[]> {
  try {
    const result = await chrome.storage.session.get(TRANSFER_DEBUG_KEY);
    return (result[TRANSFER_DEBUG_KEY] as TransferDebugEntry[] | undefined) ?? [];
  } catch {
    return [];
  }
}

export async function getLatestTransferStep(): Promise<string | null> {
  const log = await getTransferDebugLog();
  const latest = log.at(-1);
  if (!latest) return null;
  return latest.detail ? `${latest.step}: ${latest.detail}` : latest.step;
}
