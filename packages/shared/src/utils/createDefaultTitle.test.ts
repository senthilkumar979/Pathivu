import { describe, expect, it } from 'vitest';

import { createDefaultTitle } from './createDefaultTitle.js';

describe('createDefaultTitle', () => {
  it('creates a title with default prefix and provided date', () => {
    const date = new Date('2026-07-10T14:30:00.000Z');
    const title = createDefaultTitle('Recording', date);

    expect(title).toMatch(/^Recording — /);
    expect(title).toContain('2026');
  });

  it('uses custom prefix', () => {
    const date = new Date('2026-01-15T10:00:00.000Z');
    const title = createDefaultTitle('Screen Capture', date);

    expect(title).toMatch(/^Screen Capture — /);
  });

  it('defaults to current date when not provided', () => {
    const title = createDefaultTitle();
    expect(title).toMatch(/^Recording — /);
  });
});
