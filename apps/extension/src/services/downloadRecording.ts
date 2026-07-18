import { ErrorMessages } from '@padivu/shared';

const REVOKE_DELAY_MS = 60_000;

export async function downloadRecordingBlob(blob: Blob, title: string): Promise<number> {
  const safeTitle = title.replace(/[^\w\s-]/g, '').trim() || 'recording';
  const filename = `Padivu/${safeTitle}.webm`;
  const url = URL.createObjectURL(blob);

  try {
    const downloadId = await chrome.downloads.download({
      url,
      filename,
      saveAs: false,
    });

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, REVOKE_DELAY_MS);

    return downloadId;
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error instanceof Error ? error : new Error(ErrorMessages.TRANSFER_FAILED);
  }
}
