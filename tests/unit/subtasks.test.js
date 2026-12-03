import { describe, expect, it } from 'vitest';
import { KEY, loadTasks } from '../../assets/scripts/core/storage.js';
import { addSubtask, removeSubtask, subtaskProgress, toggleSubtask } from '../../assets/scripts/core/subtasks.js';
import { MAX_TITLE, addTask } from '../../assets/scripts/core/tasks.js';

const base = () => addTask(addTask([], 'Переезд', { id: 'a' }), 'Другая', { id: 'b' });
const withStep = () => addSubtask(base(), 'a', 'Коробки', { id: 's1' });

describe('подзадачи', () => {
  it('добавляет шаг только нужной задаче и не меняет исходный список', () => {
    const tasks = base();
    const next = addSubtask(tasks, 'a', '  Коробки  ', { id: 's1' });
    expect(next[0].subtasks).toEqual([{ id: 's1', title: 'Коробки', done: false }]);
    expect(next[1]).toBe(tasks[1]);
    expect(tasks[0].subtasks).toEqual([]);
  });

  it('не добавляет пустой шаг и шаг неизвестной задаче, длинный обрезает', () => {
    const tasks = base();
    expect(addSubtask(tasks, 'a', '   ')).toBe(tasks);
    expect(addSubtask(tasks, 'нет', 'Шаг')).toBe(tasks);
    expect(addSubtask(tasks, 'a', 'я'.repeat(300))[0].subtasks[0].title).toHaveLength(MAX_TITLE);
  });

  it('отмечает и удаляет шаг, саму задачу не отмечает', () => {
    const checked = toggleSubtask(withStep(), 'a', 's1');
    expect(checked[0].subtasks[0].done).toBe(true);
    expect(checked[0].done).toBe(false);
    expect(removeSubtask(checked, 'a', 's1')[0].subtasks).toEqual([]);
  });

  it('неизвестный шаг ничего не меняет', () => {
    const tasks = withStep();
    expect(toggleSubtask(tasks, 'a', 'нет')).toBe(tasks);
    expect(removeSubtask(tasks, 'нет', 's1')).toBe(tasks);
  });

  it('считает прогресс', () => {
    const tasks = toggleSubtask(addSubtask(withStep(), 'a', 'Машина', { id: 's2' }), 'a', 's2');
    expect(subtaskProgress(tasks[0])).toEqual({ done: 1, total: 2 });
  });

  it('при загрузке отбрасывает испорченные шаги', () => {
    const subtasks = [null, 5, { id: 's1', title: '  Ок ', done: 'да' }, { id: 's1', title: 'Дубль' }, { id: 's2', title: '  ' }, { title: 'Без id' }];
    const data = JSON.stringify([{ id: 'a', title: 'Задача', subtasks }]);
    const [task] = loadTasks({ getItem: (key) => (key === KEY ? data : null), setItem() {} });
    expect(task.subtasks).toEqual([{ id: 's1', title: 'Ок', done: false }]);
  });
});
