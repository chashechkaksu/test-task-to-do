import { describe, expect, it } from 'vitest';
import { completeTask, nextDue, setRepeat } from '../../assets/scripts/core/repeat.js';
import { KEY, loadTasks } from '../../assets/scripts/core/storage.js';
import { addSubtask, toggleSubtask } from '../../assets/scripts/core/subtasks.js';
import { addTask, setDue, setPriority } from '../../assets/scripts/core/tasks.js';

const today = '2026-12-03';
const base = () => addTask([], 'Полить', { id: 'a' });
const repeating = (repeat, due = today) => setRepeat(setDue(base(), 'a', due), 'a', repeat, today);
const done = (tasks, id = 'a', on = today) => completeTask(tasks, id, { today: on, newId: () => 'next' });

describe('следующая дата', () => {
  it('день, неделя, месяц', () => {
    expect(nextDue(today, 'day', today)).toBe('2026-12-04');
    expect(nextDue(today, 'week', today)).toBe('2026-12-10');
    expect(nextDue(today, 'month', today)).toBe('2027-01-03');
  });

  it('31-е в коротком месяце — последний день, потом снова 31-е', () => {
    expect(nextDue('2027-01-31', 'month', '2027-01-31', 31)).toBe('2027-02-28');
    expect(nextDue('2027-02-28', 'month', '2027-02-28', 31)).toBe('2027-03-31');
  });

  it('просроченный повтор перескакивает в будущее', () => {
    expect(nextDue('2026-11-20', 'day', today)).toBe('2026-12-04');
    expect(nextDue('2026-11-19', 'week', today)).toBe('2026-12-10'); // тот же день недели
  });
});

describe('повтор задачи', () => {
  it('без срока ставит срок на сегодня, неизвестное значение игнорирует', () => {
    expect(setRepeat(base(), 'a', 'day', today)[0]).toMatchObject({ repeat: 'day', due: today });
    const tasks = base();
    expect(setRepeat(tasks, 'a', 'year', today)).toBe(tasks);
    expect(setRepeat(repeating('day'), 'a', '', today)[0].repeat).toBeNull();
  });

  it('после выполнения появляется следующая, с шагами заново', () => {
    let tasks = setPriority(repeating('week'), 'a', 'high');
    tasks = toggleSubtask(addSubtask(tasks, 'a', 'Лейка', { id: 's' }), 'a', 's');
    const [old, next] = done(tasks);
    expect(old).toMatchObject({ done: true, repeat: null });
    expect(next).toMatchObject({ id: 'next', done: false, title: 'Полить', priority: 'high', repeat: 'week', due: '2026-12-10', order: 1 });
    expect(next.subtasks).toEqual([{ id: 'next', title: 'Лейка', done: false }]);
  });

  it('повторная отметка той же задачи не плодит копии', () => {
    const once = done(repeating('day'));
    const again = done(done(once));
    expect(again).toHaveLength(2);
  });

  it('помнит число месяца между повторами', () => {
    const first = done(repeating('month', '2027-01-31'), 'a', '2027-01-31');
    const second = completeTask(first, 'next', { today: '2027-02-28', newId: () => 'third' });
    expect(second.at(-1).due).toBe('2027-03-31');
  });

  it('обычная задача просто отмечается', () => {
    expect(done(base())).toHaveLength(1);
    expect(done(base())[0].done).toBe(true);
  });

  it('при загрузке отбрасывает неправильный повтор', () => {
    const data = JSON.stringify([{ id: 'a', title: 'x', repeat: 'year', repeatDay: 99 }]);
    const [task] = loadTasks({ getItem: (key) => (key === KEY ? data : null), setItem() {} });
    expect(task).toMatchObject({ repeat: null, repeatDay: null });
  });
});
