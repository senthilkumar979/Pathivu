'use client';

import { AlertTriangle } from 'lucide-react';
import { formatFileSize } from '@padivu/shared';

interface StorageWarningBannerProps {
  usedBytes: number;
  thresholdBytes: number;
}

export const StorageWarningBanner = ({ usedBytes, thresholdBytes }: StorageWarningBannerProps) => (
  <div
    role="status"
    className="mb-6 flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-foreground"
  >
    <AlertTriangle size={18} className="mt-0.5 shrink-0 text-warning" aria-hidden />
    <div>
      <p className="font-medium">Storage nearly full</p>
      <p className="text-muted-foreground">
        You are using {formatFileSize(usedBytes)} of your {formatFileSize(thresholdBytes)} warning
        threshold. Consider deleting old recordings or raising the limit in Settings.
      </p>
    </div>
  </div>
);
