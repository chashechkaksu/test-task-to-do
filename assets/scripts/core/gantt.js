// Диаграмма Ганта: две недели, полоска задачи идёт от начала до срока
import { monthGrid } from './calendar.js';
import { addDays } from './dates.js';

const LENGTH = 14;

export function ganttRange(day) {
  // сетка месяца начинается с понедельника: берём из неё неделю с нужным днём
  const grid = monthGrid(day);
  const monday = grid[Math.floor(grid.indexOf(day) / 7) * 7];
  return Array.from({ length: LENGTH }, (_, index) => addDays(monday, index));
}

// начало позже срока или без начала: задача занимает один день
const startOf = (task) => (task.start && task.start < task.due ? task.start : task.due);

export const inRange = (task, days) =>
  task.due !== null && task.due >= days[0] && startOf(task) <= days.at(-1);

export function ganttRows(tasks, days) {
  return tasks
    .filter((task) => inRange(task, days))
    .map((task) => {
      const start = startOf(task);
      const first = start < days[0] ? 0 : days.indexOf(start);
      const last = task.due > days.at(-1) ? days.length - 1 : days.indexOf(task.due);
      return {
        task,
        start,
        column: first + 1,
        span: last - first + 1,
        cutStart: start < days[0],
        cutEnd: task.due > days.at(-1),
      };
    })
    .sort((a, b) => a.start.localeCompare(b.start) || a.task.due.localeCompare(b.task.due));
}
