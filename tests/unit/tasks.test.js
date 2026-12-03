import { describe, expect, it } from 'vitest';
import { MAX_TITLE, addTask, removeTask, toggleTask } from '../../assets/scripts/core/tasks.js';

const now = new Date(2026, 11, 3, 0, 30);
const add = (tasks, title, id = 'a') => addTask(tasks, title, { id, now });

describe('addTask', () => {
  it('добавляет задачу с обрезанными пробелами и значениями по умолчанию', () => {
    expect(add([], '  Купить хлеб  ')).toEqual([
      {
        id: 'a',
        title: 'Купить хлеб',
        done: false,
        priority: 'none',
        start: '2026-12-03',
        due: null,
        order: 0,
        createdAt: now.getTime(),
        subtasks: [],
        repeat: null,
        color: null,
      },
    ]);
  });

  it.each(['', '   ', '\n\t'])('не добавляет пустое название %j', (title) => {
    expect(add([], title)).toEqual([]);
  });

  it('обрезает слишком длинное название, не разрывая эмодзи', () => {
    const [task] = add([], '🌸'.repeat(MAX_TITLE + 5));
    expect(task.title).toBe('🌸'.repeat(MAX_TITLE));
  });

  it('ставит новую задачу в конец и не меняет исходный список', () => {
    const first = add([], 'Первая', 'a');
    const second = add(first, 'Вторая', 'b');
    expect(second.map((t) => [t.id, t.order])).toEqual([['a', 0], ['b', 1]]);
    expect(first).toHaveLength(1);
  });
});

describe('toggleTask', () => {
  it('отмечает только выбранную задачу и снимает отметку повторным вызовом', () => {
    const tasks = add(add([], 'Первая', 'a'), 'Вторая', 'b');
    const done = toggleTask(tasks, 'b');
    expect(done.map((t) => t.done)).toEqual([false, true]);
    expect(toggleTask(done, 'b').map((t) => t.done)).toEqual([false, false]);
    expect(tasks[1].done).toBe(false);
  });
});

describe('removeTask', () => {
  it('удаляет только выбранную задачу', () => {
    const tasks = add(add([], 'Первая', 'a'), 'Вторая', 'b');
    expect(removeTask(tasks, 'a').map((t) => t.id)).toEqual(['b']);
    expect(removeTask(tasks, 'нет такой')).toEqual(tasks);
  });
});
