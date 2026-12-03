// Сохранение списка. Хранилище передаётся параметром (в браузере это localStorage).
import { toHue } from './colors.js';
import { isDate } from './dates.js';
import { REPEATS } from './repeat.js';
import { restoreSubtasks } from './subtasks.js';
import { PRIORITIES, createTask, normalizeTitle } from './tasks.js';

export const KEY = 'todo.tasks';
export const BACKUP_KEY = 'todo.tasks.backup';

// Превращает запись из хранилища или файла в правильную задачу или возвращает null
export function restore(item) {
  if (typeof item?.id !== 'string' || typeof item.title !== 'string') return null;
  const title = normalizeTitle(item.title);
  if (!title) return null;
  const task = { ...createTask(title, { id: item.id }), ...item, title };
  task.done = item.done === true;
  if (!PRIORITIES.includes(task.priority)) task.priority = 'none';
  task.color = toHue(task.color);
  if (!isDate(task.due)) task.due = null;
  if (!isDate(task.start)) task.start = null;
  if (task.start && task.due && task.start > task.due) task.start = task.due;
  if (!REPEATS.includes(task.repeat)) task.repeat = null;
  const { repeatDay } = task;
  if (repeatDay !== undefined && !(Number.isInteger(repeatDay) && repeatDay >= 1 && repeatDay <= 31)) task.repeatDay = null;
  task.subtasks = restoreSubtasks(task.subtasks);
  return task;
}

export function isFirstVisit(storage) {
  try {
    return storage.getItem(KEY) === null;
  } catch {
    return false;
  }
}

export function loadTasks(storage) {
  let raw = null;
  try {
    raw = storage.getItem(KEY);
    if (raw === null) return [];
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) throw new TypeError('Ожидался массив задач');
    return data.map(restore).filter(Boolean);
  } catch {
    // Копия испорченных данных, чтобы следующее сохранение их не уничтожило
    if (raw !== null) saveRaw(storage, BACKUP_KEY, raw);
    return [];
  }
}

function saveRaw(storage, key, value) {
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

// false значит «сохранить не удалось»: интерфейс предупредит пользователя
export const saveTasks = (storage, tasks) => saveRaw(storage, KEY, JSON.stringify(tasks));
