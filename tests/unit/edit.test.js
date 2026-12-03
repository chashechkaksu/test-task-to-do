import { describe, expect, it } from 'vitest';
import { loadTasks, KEY } from '../../assets/scripts/core/storage.js';
import { addTask, filterTasks, removeTask, renameTask, restoreTask, setPriority, toggleTask } from '../../assets/scripts/core/tasks.js';

const now = new Date(2026, 11, 3);
const three = ['a', 'b', 'c'].reduce((list, id) => addTask(list, `Задача ${id}`, { id, now }), []);
const ids = (list) => list.map((task) => task.id);

describe('renameTask', () => {
  it('меняет название только выбранной задачи и обрезает пробелы', () => {
    expect(renameTask(three, 'b', '  Новое  ').map((t) => t.title)).toEqual(['Задача a', 'Новое', 'Задача c']);
  });

  it.each(['', '   '])('оставляет прежнее название вместо пустого %j', (title) => {
    expect(renameTask(three, 'b', title)).toBe(three);
  });

  it('возвращает тот же список, если название не изменилось', () => {
    expect(renameTask(three, 'b', 'Задача b')).toBe(three);
  });
});

describe('setPriority', () => {
  it('ставит приоритет выбранной задаче', () => {
    expect(setPriority(three, 'a', 'high').map((t) => t.priority)).toEqual(['high', 'none', 'none']);
  });

  it('не принимает неизвестное значение', () => {
    expect(setPriority(three, 'a', 'urgent')).toBe(three);
  });

  it('при загрузке заменяет неизвестный приоритет на «нет»', () => {
    const raw = JSON.stringify([{ id: 'x', title: 'Задача', priority: 'urgent' }]);
    const storage = { getItem: (key) => (key === KEY ? raw : null), setItem: () => {} };
    expect(loadTasks(storage)[0].priority).toBe('none');
  });
});

describe('filterTasks', () => {
  const mixed = toggleTask(three, 'b');

  it.each([
    ['all', ['a', 'b', 'c']],
    ['active', ['a', 'c']],
    ['done', ['b']],
  ])('фильтр %s', (filter, expected) => {
    expect(ids(filterTasks(mixed, filter))).toEqual(expected);
  });
});

describe('restoreTask', () => {
  it('возвращает удалённую задачу на прежнее место', () => {
    expect(ids(restoreTask(removeTask(three, 'b'), three[1]))).toEqual(['a', 'b', 'c']);
  });

  it('не создаёт дубликат', () => {
    expect(restoreTask(three, three[1])).toBe(three);
  });
});
