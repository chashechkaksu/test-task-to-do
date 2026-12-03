import { toDateString } from './dates.js';

// Созданная повтором копия ещё «не наступила»: иначе цветок никогда бы не расцвёл
export const countedTasks = (tasks, today = toDateString(new Date())) =>
  tasks.filter((task) => task.done || !task.copy || !(task.due > today));

// Этап роста растения: 0 росток, 1–3 листья, 4 цветок
export function plantStage(tasks, today) {
  const counted = countedTasks(tasks, today);
  const done = counted.filter((task) => task.done).length;
  if (!done) return 0;
  if (done === counted.length) return 4;
  return Math.ceil((done / counted.length) * 3);
}
