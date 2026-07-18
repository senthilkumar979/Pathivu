import { describe, expect, it } from 'vitest';

import { formatFileSize } from './formatFileSize.js';

describe('formatFileSize', () => {
  it('formats zero bytes', () => {
    expect(formatFileSize(0)).toBe('0 B');
  });

  it('formats bytes', () => {
    expect(formatFileSize(512)).toBe('512 B');
  });

  it('formats kilobytes', () => {
    expect(formatFileSize(1024)).toBe('1 KB');
  });

  it('formats megabytes with one decimal for small values', () => {
    expect(formatFileSize(1_572_864)).toBe('1.5 MB');
  });

  it('formats gigabytes', () => {
    expect(formatFileSize(1_073_741_824)).toBe('1 GB');
  });

  it('handles negative values gracefully', () => {
    expect(formatFileSize(-100)).toBe('0 B');
  });

  it('handles non-finite values gracefully', () => {
    expect(formatFileSize(Infinity)).toBe('0 B');
  });
});
