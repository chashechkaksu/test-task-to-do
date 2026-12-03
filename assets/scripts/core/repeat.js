// Повторяющиеся задачи
import { newId as randomId } from './id.js';
import { addMonths } from './calendar.js';
import { addDays, toDateString } from './dates.js';
import { toggleTask } from './tasks.js';

export const REPEATS = ['day', 'week', 'month'];

// anchor — число месяца, которого держится ежемесячный повтор (31-е не «съезжает» на 28-е)
function step(due, repeat, count, anchor) {
  if (repeat === 'day') return addDays(due, count);
  if (repeat === 'week') return addDays(due, 7 * count);
  const month = addMonths(`${due.slice(0, 7)}-01`, count).slice(0, 7);
  const [year, number] = month.split('-').map(Number);
  const last = new Date(year, number, 0).getDate();
  return `${month}-${String(Math.min(anchor, last)).padStart(2, '0')}`;
}

// ближайшая дата повтора после due и после сегодняшнего дня
export function nextDue(due, repeat, today, anchor = Number(due.slice(8))) {
  let count = 1;
  while (step(due, repeat, count, anchor) <= today) count += 1;
  return step(due, repeat, count, anchor);
}

// пустая строка выключает повтор; без срока он начинается сегодня
export function setRepeat(tasks, id, value, today = toDateString(new Date())) {
  const repeat = value || null;
  const task = tasks.find((item) => item.id === id);
  if (!task || task.repeat === repeat || (repeat && !REPEATS.includes(repeat))) return tasks;
  const due = repeat ? task.due ?? today : task.due;
  const start = due && task.start > due ? due : task.start;
  return tasks.map((item) => (item === task ? { ...item, repeat, start, due, ...(item.repeatDay && { repeatDay: null }) } : item));
}

// отмечает задачу; у повторяющейся повтор «переезжает» в новую копию
export function completeTask(tasks, id, { today = toDateString(new Date()), newId = randomId } = {}) {
  const task = tasks.find((item) => item.id === id);
  if (!task) return tasks;
  const repeats = !task.done && task.repeat !== null;
  const toggled = toggleTask(tasks, id);
  if (!repeats) return toggled;
  const next = toggled.map((item) => (item.id === id ? { ...item, repeat: null } : item));

  const base = task.due ?? today;
  const repeatDay = task.repeatDay ?? Number(base.slice(8));
  const due = nextDue(base, task.repeat, today, repeatDay);
  return [...next, {
    ...task,
    id: newId(),
    done: false,
    copy: true,
    start: due, // в календаре копия стоит в свой день, а не тянется весь период
    due,
    repeatDay,
    createdAt: Date.now(),
    order: Math.max(...tasks.map((item) => item.order)) + 1,
    subtasks: task.subtasks.map((sub) => ({ ...sub, id: newId(), done: false })),
  }];
}
