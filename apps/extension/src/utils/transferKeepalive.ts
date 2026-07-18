const KEEPALIVE_INTERVAL_MS = 5_000;

export function startTransferKeepalive(): () => void {
  const interval = setInterval(() => {
    void chrome.runtime.getPlatformInfo().catch(() => undefined);
  }, KEEPALIVE_INTERVAL_MS);

  return () => {
    clearInterval(interval);
  };
}
