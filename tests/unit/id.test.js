import { afterEach, describe, expect, it, vi } from 'vitest';
import { newId } from '../../assets/scripts/core/id.js';
import { createTask } from '../../assets/scripts/core/tasks.js';

describe('newId', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('работает без randomUUID: по http с адреса в локальной сети его нет', () => {
    const real = globalThis.crypto;
    vi.stubGlobal('crypto', { getRandomValues: (array) => real.getRandomValues(array) });
    const ids = Array.from({ length: 1000 }, newId);
    expect(new Set(ids).size).toBe(1000);
    expect(createTask('Задача').id).toMatch(/^[0-9a-f]{32}$/);
  });
});
