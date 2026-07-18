import { describe, expect, it } from 'vitest';

import { formatDate } from './formatDate.js';

describe('formatDate', () => {
  it('formats a valid ISO string', () => {
    const result = formatDate('2026-07-10T14:30:00.000Z');
    expect(result).toContain('2026');
    expect(result).toContain('Jul');
  });

  it('returns "Invalid date" for invalid input', () => {
    expect(formatDate('not-a-date')).toBe('Invalid date');
  });

  it('accepts a custom locale', () => {
    const result = formatDate('2026-07-10T14:30:00.000Z', 'de-DE');
    expect(result).toBeTruthy();
    expect(result).not.toBe('Invalid date');
  });
});
