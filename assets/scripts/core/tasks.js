// Чистые функции для работы со списком задач: без DOM и без хранилища.
// Каждая возвращает новый массив и не меняет переданный.

export const MAX_TITLE = 200;

// Array.from режет по символам, а не по половинкам эмодзи
export const normalizeTitle = (title) => Array.from(title.trim()).slice(0, MAX_TITLE).join('');

// Дата по местному времени: toISOString() после полуночи дал бы вчерашний день
export function toDateString(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function createTask(title, { id = crypto.randomUUID(), now = new Date(), order = 0 } = {}) {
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
