import { describe, expect, it } from 'vitest';
import { addTask, moveTask } from '../../assets/scripts/core/tasks.js';

const list = () => ['a', 'b', 'c', 'd'].reduce((tasks, id) => addTask(tasks, id, { id }), []);
const ids = (tasks) => tasks.map((task) => task.id).join('');

describe('перемещение задач', () => {
  it('ставит задачу на место другой в обе стороны и перенумеровывает', () => {
    expect(ids(moveTask(list(), 'a', 'c'))).toBe('bcad');
    const back = moveTask(list(), 'd', 'b');
    expect(ids(back)).toBe('adbc');
    expect(back.map((task) => task.order)).toEqual([0, 1, 2, 3]);
  });

  it('не меняет список, если двигать некуда', () => {
    const tasks = list();
    expect(moveTask(tasks, 'a', 'a')).toBe(tasks);
    expect(moveTask(tasks, 'a', 'нет')).toBe(tasks);
    expect(moveTask(tasks, 'нет', 'a')).toBe(tasks);
  });

  it('новая задача после перемещения встаёт в конец', () => {
    expect(ids(addTask(moveTask(list(), 'd', 'a'), 'e', { id: 'e' }))).toBe('dabce');
  });
});
