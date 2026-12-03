// Задачи в файл и обратно. Файл — чужие данные, поэтому каждая запись проверяется.
import { restore } from './storage.js';

export const exportData = (tasks) => JSON.stringify({ app: 'todo', version: 1, tasks }, null, 2);

export function readData(text) {
  const data = JSON.parse(text);
  const list = Array.isArray(data) ? data : data?.tasks;
  if (!Array.isArray(list)) throw new TypeError('В файле нет списка задач');
  const seen = new Set();
  return list.map(restore).filter((task) => task && !seen.has(task.id) && seen.add(task.id));
}

// добавляет в конец только задачи с незнакомым id: свои не меняются
export function mergeTasks(tasks, incoming) {
  const known = new Set(tasks.map((task) => task.id));
  const added = incoming.filter((task) => !known.has(task.id));
  if (!added.length) return tasks;
  const start = Math.max(-1, ...tasks.map((task) => task.order)) + 1;
  return [...tasks, ...added.map((task, index) => ({ ...task, order: start + index }))];
}
