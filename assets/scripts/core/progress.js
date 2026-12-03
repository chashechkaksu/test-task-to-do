// Этап роста растения: 0 росток, 1–3 листья, 4 цветок
export function plantStage(tasks) {
  const done = tasks.filter((task) => task.done).length;
  if (!done) return 0;
  if (done === tasks.length) return 4;
  return Math.ceil((done / tasks.length) * 3);
}
