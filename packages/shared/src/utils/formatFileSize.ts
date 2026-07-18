const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const;

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return '0 B';
  }

  if (bytes === 0) {
    return '0 B';
  }

  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), UNITS.length - 1);
  const value = bytes / Math.pow(1024, exponent);
  const unit = UNITS[exponent] ?? 'B';
  const rounded = Math.round(value);
  const isWholeNumber = Math.abs(value - rounded) < 0.05;

  const formatted =
    !isWholeNumber && value < 10 && exponent > 0 ? value.toFixed(1) : rounded.toString();

  return `${formatted} ${unit}`;
}
