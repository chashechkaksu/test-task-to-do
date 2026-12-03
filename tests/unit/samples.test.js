import { describe, expect, it } from 'vitest';
import { sampleTasks } from '../../assets/scripts/core/samples.js';
import { KEY, isFirstVisit } from '../../assets/scripts/core/storage.js';

const fake = (value) => ({ getItem: (key) => (key === KEY ? value : null) });

describe('первый заход', () => {
  it('это когда списка ещё нет', () => expect(isFirstVisit(fake(null))).toBe(true));
  it.each(['[]', 'сломано{'])('не первый, если что-то уже сохранено: %j', (value) => {
    expect(isFirstVisit(fake(value))).toBe(false);
  });
  it('без хранилища примеры не показываются', () => expect(isFirstVisit(null)).toBe(false));
});

describe('sampleTasks', () => {
  const tasks = sampleTasks(new Date(2026, 11, 3));

  it('четыре задачи разных приоритетов, одна выполнена', () => {
    expect(tasks.map((t) => t.priority)).toEqual(['high', 'medium', 'low', 'none']);
    expect(tasks.filter((t) => t.done)).toHaveLength(1);
    expect(new Set(tasks.map((t) => t.id)).size).toBe(4);
    expect(tasks.map((t) => t.order)).toEqual([0, 1, 2, 3]);
  });

  it('сроки считаются от сегодняшнего дня, просрочек нет', () => {
    expect(tasks.map((t) => t.due)).toEqual(['2026-12-03', '2026-12-03', '2026-12-06', '2026-12-03']);
  });
});
