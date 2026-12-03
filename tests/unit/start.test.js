import { describe, expect, it } from 'vitest';
import { addTask, setStart } from '../../assets/scripts/core/tasks.js';

describe('дата начала', () => {
  const base = () => [{ ...addTask([], 'x', { id: 'a' })[0], start: '2026-12-01', due: '2026-12-05' }];

  it('меняется и стирается, позже срока не бывает', () => {
    expect(setStart(base(), 'a', '2026-12-02')[0].start).toBe('2026-12-02');
    expect(setStart(base(), 'a', '')[0].start).toBeNull();
    expect(setStart(base(), 'a', '2026-12-09')[0].start).toBe('2026-12-05');
  });

  it('неправильную дату игнорирует', () => {
    const tasks = base();
    expect(setStart(tasks, 'a', '0002-01-01')).toBe(tasks);
  });
});
