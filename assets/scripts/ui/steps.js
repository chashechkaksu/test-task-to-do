// Шаги внутри карточки. Строки не пересоздаются, чтобы не терялся фокус.
import { subtaskProgress } from '../core/subtasks.js';

function createRow(step, template) {
  const row = template.content.firstElementChild.cloneNode(true);
  row.dataset.step = step.id;
  row.querySelector('.steps__title').id = `step-${step.id}`;
  row.querySelector('.steps__check').setAttribute('aria-labelledby', `step-${step.id}`);
  return row;
}

export function fillSteps(card, task, template) {
  const block = card.querySelector('.steps');
  const list = block.querySelector('.steps__list');
  const { done, total } = subtaskProgress(task);

  // пустой блок виден, только пока его открыли для первого шага
  block.hidden = total === 0 && !block.open;
  block.querySelector('.steps__count').textContent = total ? `Шаги: ${done} из ${total}` : 'Шаги';
  const bar = block.querySelector('.steps__bar');
  bar.max = total || 1;
  bar.value = done;
  block.querySelector('.steps__input').setAttribute('aria-label', `Новый шаг задачи «${task.title}»`);

  const rows = new Map([...list.children].map((row) => [row.dataset.step, row]));
  task.subtasks.forEach((step, index) => {
    const row = rows.get(step.id) ?? createRow(step, template);
    rows.delete(step.id);
    row.querySelector('.steps__title').textContent = step.title;
    row.querySelector('.steps__check').checked = step.done;
    row.querySelector('.steps__remove').setAttribute('aria-label', `Удалить шаг «${step.title}»`);
    row.classList.toggle('steps__item--done', step.done);
    if (list.children[index] !== row) list.insertBefore(row, list.children[index] ?? null);
  });
  rows.forEach((row) => row.remove());
}
