import { newId } from './id.js';
import { normalizeTitle } from './tasks.js';

// Подзадачи («шаги»): чистые функции, как и в tasks.js

// меняет шаги одной задачи; если change вернул тот же массив, список не меняется
function withSubtasks(tasks, taskId, change) {
  const task = tasks.find((item) => item.id === taskId);
  if (!task) return tasks;
  const subtasks = change(task.subtasks);
  if (subtasks === task.subtasks) return tasks;
  return tasks.map((item) => (item === task ? { ...item, subtasks } : item));
}

export function addSubtask(tasks, taskId, title, { id = newId() } = {}) {
  const clean = normalizeTitle(title);
  if (!clean) return tasks;
  return withSubtasks(tasks, taskId, (steps) => [...steps, { id, title: clean, done: false }]);
}

export const toggleSubtask = (tasks, taskId, id) =>
  withSubtasks(tasks, taskId, (steps) =>
    steps.some((step) => step.id === id)
      ? steps.map((step) => (step.id === id ? { ...step, done: !step.done } : step))
      : steps);

export const removeSubtask = (tasks, taskId, id) =>
  withSubtasks(tasks, taskId, (steps) =>
    steps.some((step) => step.id === id) ? steps.filter((step) => step.id !== id) : steps);

export const subtaskProgress = (task) => ({
  done: task.subtasks.filter((step) => step.done).length,
  total: task.subtasks.length,
});

// проверка шагов из хранилища: битые и повторяющиеся отбрасываются
export function restoreSubtasks(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  return value.flatMap((item) => {
    if (typeof item?.id !== 'string' || typeof item.title !== 'string' || seen.has(item.id)) return [];
    const title = normalizeTitle(item.title);
    if (!title) return [];
    seen.add(item.id);
    return [{ id: item.id, title, done: item.done === true }];
  });
}
