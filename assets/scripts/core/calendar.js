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
