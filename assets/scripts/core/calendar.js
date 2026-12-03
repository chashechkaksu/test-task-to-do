// Сетка месяца: нужна выбору даты, позже — большому календарю
import { addDays, toDate, toDateString } from './dates.js';

// 42 дня (6 недель) с понедельника, в которые входит месяц даты value
export function monthGrid(value) {
  const first = `${value.slice(0, 7)}-01`;
  const weekday = (toDate(first).getDay() + 6) % 7; // 0 — понедельник
  return Array.from({ length: 42 }, (_, index) => addDays(first, index - weekday));
}

// тот же день через несколько месяцев; 31-е в коротком месяце становится последним днём
export function addMonths(value, months) {
  const date = toDate(value);
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, last));
  return toDateString(date);
}

// дата срока -> задачи этого дня
export function tasksByDate(tasks) {
  const days = new Map();
  tasks.forEach((task) => {
    if (task.due === null) return;
    days.set(task.due, [...(days.get(task.due) ?? []), task]);
  });
  return days;
}

export const monthTitle = (value) => {
  const name = new Intl.DateTimeFormat('ru', { month: 'long' }).format(toDate(value));
  return `${name[0].toUpperCase()}${name.slice(1)} ${value.slice(0, 4)}`;
};

export const fullDate = (value) =>
  new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long', year: 'numeric' }).format(toDate(value)).replace(' г.', '');

// на какую дату перейти по клавише; null — клавиша не про даты
export function dateByKey(value, key) {
  const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
  if (Object.hasOwn(steps, key)) return addDays(value, steps[key]);
  if (key === 'PageUp') return addMonths(value, -1);
  if (key === 'PageDown') return addMonths(value, 1);
  return null;
}
