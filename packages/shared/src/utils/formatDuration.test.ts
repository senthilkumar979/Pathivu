import { describe, expect, it } from 'vitest';

import { formatDuration } from './formatDuration.js';

describe('formatDuration', () => {
  it('formats zero seconds', () => {
    expect(formatDuration(0)).toBe('00:00:00');
  });

  it('formats seconds only', () => {
    expect(formatDuration(45)).toBe('00:00:45');
  });

  it('formats minutes and seconds', () => {
    expect(formatDuration(125)).toBe('00:02:05');
  });

  it('formats hours, minutes, and seconds', () => {
    expect(formatDuration(4515)).toBe('01:15:15');
  });

  it('floors fractional seconds', () => {
    expect(formatDuration(59.9)).toBe('00:00:59');
  });

  it('handles negative values gracefully', () => {
    expect(formatDuration(-10)).toBe('00:00:00');
  });

  it('handles non-finite values gracefully', () => {
    expect(formatDuration(Infinity)).toBe('00:00:00');
    expect(formatDuration(NaN)).toBe('00:00:00');
  });
});
