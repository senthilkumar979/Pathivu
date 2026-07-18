import { afterEach, describe, expect, it, vi } from 'vitest';

import { generateId } from './generateId.js';

describe('generateId', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uses crypto.randomUUID when available', () => {
    const mockUuid = 'test-uuid-1234';
    vi.stubGlobal('crypto', { randomUUID: () => mockUuid });

    expect(generateId()).toBe(mockUuid);
  });

  it('falls back to timestamp-based id when crypto is unavailable', () => {
    vi.stubGlobal('crypto', undefined);

    const id = generateId();
    expect(id).toMatch(/^[a-z0-9]+-[a-z0-9]+$/);
  });

  it('generates unique ids on fallback path', () => {
    vi.stubGlobal('crypto', undefined);

    const id1 = generateId();
    const id2 = generateId();
    expect(id1).not.toBe(id2);
  });
});
