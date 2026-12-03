import { newId } from './id.js';
import { coversDay } from './calendar.js';
import { toHue } from './colors.js';
import { addDays, isDate, isOverdue, toDateString } from './dates.js';

// Чистые функции для работы со списком задач: без DOM и без хранилища.
// Каждая возвращает новый массив и не меняет переданный.

export const MAX_TITLE = 200;
export const PRIORITIES = ['none', 'low', 'medium', 'high'];

// Array.from режет по символам, а не по половинкам эмодзи
export const normalizeTitle = (title) => Array.from(title.trim()).slice(0, MAX_TITLE).join('');

export function createTask(title, { id = newId(), now = new Date(), order = 0 } = {}) {
  return {
    id,
    title,
    done: false,
    priority: 'none',
    start: toDateString(now),
    due: null,
    order,
    createdAt: now.getTime(),
    subtasks: [],
    repeat: null,
    color: null,
  };
}

export function addTask(tasks, title, options = {}) {
  const clean = normalizeTitle(title);
  if (!clean) return tasks;
  const order = Math.max(-1, ...tasks.map((task) => task.order)) + 1;
  return [...tasks, createTask(clean, { ...options, order })];
}

export const toggleTask = (tasks, id) =>
  tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task));

export const removeTask = (tasks, id) => tasks.filter((task) => task.id !== id);

export function renameTask(tasks, id, title) {
  const clean = normalizeTitle(title);
  const task = tasks.find((item) => item.id === id);
  if (!clean || !task || task.title === clean) return tasks;
  return tasks.map((item) => (item === task ? { ...item, title: clean } : item));
}

export function setPriority(tasks, id, priority) {
  if (!PRIORITIES.includes(priority)) return tasks;
  return tasks.map((task) => (task.id === id ? { ...task, priority } : task));
}

export function filterTasks(tasks, filter, today = toDateString(new Date())) {
  // как в календаре: задача «идёт» во все дни от начала до срока
  const during = (days) => tasks.filter((task) => days.some((day) => coversDay(task, day)));
  if (filter === 'today') return during([today]);
  if (filter === 'tomorrow') return during([addDays(today, 1)]);
  if (filter === 'week') return during(Array.from({ length: 7 }, (_, index) => addDays(today, index)));
  if (filter === 'overdue') return tasks.filter((task) => isOverdue(task, today));
  if (filter === 'active') return tasks.filter((task) => !task.done);
  if (filter === 'done') return tasks.filter((task) => task.done);
  return tasks;
}

export function restoreTask(tasks, removed) {
  if (tasks.some((task) => task.id === removed.id)) return tasks;
  return [...tasks, removed].sort((a, b) => a.order - b.order);
}

// hue: оттенок 0–359 или null («цвет по приоритету»)
export function setColor(tasks, id, hue) {
  const color = toHue(hue);
  const task = tasks.find((item) => item.id === id);
  if (!task || task.color === color) return tasks;
  return tasks.map((item) => (item === task ? { ...item, color } : item));
}

// пустая строка снимает срок, неправильная дата игнорируется
export function setDue(tasks, id, value) {
  const due = value || null;
  const task = tasks.find((item) => item.id === id);
  if (!task || task.due === due || (due !== null && !isDate(due))) return tasks;
  const start = due && task.start > due ? due : task.start;
  return tasks.map((item) => (item === task ? { ...item, start, due, ...(item.repeatDay && { repeatDay: null }) } : item));
}

const forSearch = (text) => text.trim().toLowerCase().replaceAll('ё', 'е');

export function searchTasks(tasks, query) {
  const needle = forSearch(query);
  return needle ? tasks.filter((task) => forSearch(task.title).includes(needle)) : tasks;
}

// задача id встаёт на место задачи targetId, остальные сдвигаются
export function moveTask(tasks, id, targetId) {
  const from = tasks.findIndex((task) => task.id === id);
  const to = tasks.findIndex((task) => task.id === targetId);
  if (from === -1 || to === -1 || from === to) return tasks;
  const next = [...tasks];
  next.splice(to, 0, ...next.splice(from, 1));
  return next.map((task, order) => (task.order === order ? task : { ...task, order }));
}

// начало не может быть позже срока; пустая строка его стирает
export function setStart(tasks, id, value) {
  const task = tasks.find((item) => item.id === id);
  if (!task || (value && !isDate(value))) return tasks;
  let start = value || null;
  if (start && task.due && start > task.due) start = task.due;
  if (task.start === start) return tasks;
  return tasks.map((item) => (item === task ? { ...item, start } : item));
}
