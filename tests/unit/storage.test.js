import { describe, expect, it } from 'vitest';
import { BACKUP_KEY, KEY, loadTasks, saveTasks } from '../../assets/scripts/core/storage.js';
import { addTask } from '../../assets/scripts/core/tasks.js';

const fakeStorage = (initial = {}) => {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
  };
};
const broken = {
  getItem: () => { throw new Error('SecurityError'); },
  setItem: () => { throw new Error('QuotaExceededError'); },
};
const sample = addTask([], 'Полить цветы', { id: 'a', now: new Date(2026, 11, 3) });

describe('saveTasks и loadTasks', () => {
  it('возвращает то, что сохранили', () => {
    const storage = fakeStorage();
    expect(saveTasks(storage, sample)).toBe(true);
    expect(loadTasks(storage)).toEqual(sample);
  });

  it('на чистом хранилище возвращает пустой список', () => {
    expect(loadTasks(fakeStorage())).toEqual([]);
  });

  it.each(['не json{', '{"a":1}', 'null', '42'])('не падает на испорченных данных %j и сохраняет их копию', (raw) => {
    const storage = fakeStorage({ [KEY]: raw });
    expect(loadTasks(storage)).toEqual([]);
    expect(storage.getItem(BACKUP_KEY)).toBe(raw);
  });

  it('отбрасывает негодные записи и дополняет неполные', () => {
    const raw = JSON.stringify([null, 5, { id: 'x' }, { id: 'y', title: '  ' }, { id: 'z', title: 'Старая', done: 'да' }]);
    const tasks = loadTasks(fakeStorage({ [KEY]: raw }));
    expect(tasks).toHaveLength(1);
    expect(tasks[0]).toMatchObject({ id: 'z', title: 'Старая', done: false, priority: 'none', subtasks: [], color: null });
  });

  it('не падает, если хранилище недоступно', () => {
    expect(loadTasks(broken)).toEqual([]);
    expect(saveTasks(broken, sample)).toBe(false);
  });
});
