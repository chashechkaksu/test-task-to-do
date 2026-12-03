// Примеры для первого захода: показывают, что умеет список
import { addDays, toDateString } from './dates.js';
import { createTask } from './tasks.js';

export function sampleTasks(now = new Date()) {
  const today = toDateString(now);
  const samples = [
    { title: 'Отметь эту задачу, и растение подрастёт', priority: 'high', due: today },
    { title: 'Дважды нажми на текст, чтобы изменить', priority: 'medium', due: today },
    { title: 'Выбери цвет кружком в углу', priority: 'low', due: addDays(today, 3) },
    { title: 'Открыть список задач', done: true, due: today },
  ];
  return samples.map(({ title, ...fields }, order) => ({ ...createTask(title, { now, order }), ...fields }));
}
