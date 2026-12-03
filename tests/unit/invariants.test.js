// Согласованность частей приложения на случайных данных.
// Генератор с «зерном»: упавший случай повторяется точно так же.
import { describe, expect, it } from 'vitest';
import { calendarLanes, coversDay, monthGrid } from '../../assets/scripts/core/calendar.js';
import { addDays } from '../../assets/scripts/core/dates.js';
import { countedTasks, plantStage } from '../../assets/scripts/core/progress.js';
import { completeTask, setRepeat } from '../../assets/scripts/core/repeat.js';
import { KEY, loadTasks, saveTasks } from '../../assets/scripts/core/storage.js';
import { addSubtask, toggleSubtask } from '../../assets/scripts/core/subtasks.js';
import { addTask, filterTasks, moveTask, removeTask, renameTask, restoreTask, setColor, setDue, setPriority, setStart, toggleTask } from '../../assets/scripts/core/tasks.js';
import { exportData, mergeTasks, readData } from '../../assets/scripts/core/transfer.js';

const today = '2026-12-03';

function random(seed) {
  let state = seed;
  const next = () => (state = (state * 48271) % 2147483647) / 2147483647;
  const int = (n) => Math.floor(next() * n);
  const pick = (list) => list[int(list.length)];
  return { int, pick };
}

// длинная случайная история действий пользователя
function history(seed, steps = 200) {
  const { int, pick } = random(seed);
  const date = () => pick(['', addDays(today, int(90) - 45)]);
  let tasks = [];
  let removed = null;
  let id = 0;
  const newId = () => `id${(id += 1)}`;
  const seen = [];

  for (let step = 0; step < steps; step += 1) {
    const task = tasks.length ? pick(tasks) : null;
    const actions = [
      () => addTask(tasks, pick(['Дело', '  ', '<b>x</b>', 'я'.repeat(300)]), { id: newId(), now: new Date(2026, 11, 3) }),
      ...(task ? [
        () => toggleTask(tasks, task.id),
        () => completeTask(tasks, task.id, { today, newId }),
        () => { removed = task; return removeTask(tasks, task.id); },
        () => renameTask(tasks, task.id, pick(['Новое', ''])),
        () => setDue(tasks, task.id, date()),
        () => setStart(tasks, task.id, date()),
        () => setRepeat(tasks, task.id, pick(['', 'day', 'week', 'month']), today),
        () => setPriority(tasks, task.id, pick(['none', 'low', 'medium', 'high'])),
        () => setColor(tasks, task.id, pick([null, int(360)])),
        () => moveTask(tasks, task.id, pick(tasks).id),
        () => addSubtask(tasks, task.id, 'Шаг', { id: newId() }),
        () => (task.subtasks.length ? toggleSubtask(tasks, task.id, pick(task.subtasks).id) : tasks),
      ] : []),
      () => (removed ? restoreTask(tasks, removed) : tasks),
    ];
    tasks = pick(actions)();
    seen.push(tasks);
  }
  return seen;
}

const storage = () => {
  const data = new Map();
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), data };
};

describe.each([1, 2, 3, 4, 5, 6, 7, 8])('случайная история %i', (seed) => {
  const states = history(seed);

  it('id не повторяются, начало не позже срока', () => {
    for (const tasks of states) {
      expect(new Set(tasks.map((task) => task.id)).size).toBe(tasks.length);
      expect(tasks.filter((task) => task.start && task.due && task.start > task.due)).toEqual([]);
    }
  });

  it('после сохранения, загрузки, экспорта и импорта ничего не теряется', () => {
    for (const tasks of states.filter((_, index) => index % 10 === 0)) {
      const box = storage();
      saveTasks(box, tasks);
      expect(box.data.has(KEY)).toBe(true);
      expect(loadTasks(box)).toEqual(tasks);
      expect(readData(exportData(tasks))).toEqual(tasks);
      expect(mergeTasks(tasks, readData(exportData(tasks)))).toBe(tasks);
    }
  });

  it('календарь и фильтры по дням отвечают одинаково', () => {
    const tasks = states.at(-1);
    const days = monthGrid(today);
    const lanes = calendarLanes(tasks, days);
    days.forEach((day, index) => {
      const inCell = lanes[index].filter(Boolean).map((piece) => piece.task.id).sort();
      expect(inCell).toEqual(tasks.filter((task) => coversDay(task, day)).map((task) => task.id).sort());
    });
    for (const [filter, day] of [['today', today], ['tomorrow', addDays(today, 1)]]) {
      expect(filterTasks(tasks, filter, today)).toEqual(tasks.filter((task) => coversDay(task, day)));
    }
  });

  it('растение цветёт ровно тогда, когда в счётчике всё сделано', () => {
    for (const tasks of states) {
      const counted = countedTasks(tasks, today);
      const all = counted.length > 0 && counted.every((task) => task.done);
      expect(plantStage(tasks, today) === 4).toBe(all);
    }
  });
});

describe('отмена удаления после перестановки', () => {
  it('возвращает задачу на то же место', () => {
    let tasks = ['a', 'b', 'c', 'd'].reduce((list, id) => addTask(list, id, { id }), []);
    tasks = moveTask(tasks, 'd', 'a'); // d a b c
    const removed = tasks[2];
    tasks = removeTask(tasks, removed.id);
    tasks = moveTask(tasks, 'c', 'd'); // c d a — порядок переписан
    expect(restoreTask(tasks, removed).map((task) => task.id).join('')).toContain('ab');
  });
});
