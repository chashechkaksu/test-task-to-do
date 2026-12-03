// Отрисовка списка. Существующие карточки не пересоздаются,
// поэтому фокус и анимации не сбиваются.

import { hueColor } from '../core/colors.js';
import { formatDue, isOverdue, toDateString } from '../core/dates.js';
import { PRIORITIES } from '../core/tasks.js';
import { fillSteps } from './steps.js';

const ENTER_MS = 300;
const EVERY = { day: 'каждый день', week: 'каждую неделю', month: 'каждый месяц' };

export function createList(listElement, template, stepTemplate) {
  const cards = new Map(); // id задачи -> <li>
  let known = null; // id, которые уже показывали: повторно они не «влетают»

  function createCard(task) {
    const card = template.content.firstElementChild.cloneNode(true);
    card.dataset.id = task.id;
    card.dataset.tape = task.order % 4;
    card.querySelector('.task__title').id = `title-${task.id}`;
    // название подписывает флажок, но не переключает его: двойной клик нужен для правки
    card.querySelector('.task__check').setAttribute('aria-labelledby', `title-${task.id}`);
    return card;
  }

  function fill(card, task) {
    // textContent: название никогда не разбирается как HTML
    card.querySelector('.task__title').textContent = task.title;
    card.querySelector('.task__check').checked = task.done;
    if (task.color === null) card.style.removeProperty('--card');
    else card.style.setProperty('--card', hueColor(task.color));
    card.querySelector('.task__color').setAttribute('aria-label', `Цвет задачи «${task.title}»`);
    card.querySelector('.task__handle').setAttribute('aria-label', `Переместить задачу «${task.title}»`);
    card.querySelector('.task__more').setAttribute('aria-label', `Действия с задачей «${task.title}»`);
    card.querySelector('.task__priority').value = task.priority;
    card.querySelector('.task__priority').setAttribute('aria-label', `Приоритет задачи «${task.title}»`);
    card.querySelector('.task__edit').setAttribute('aria-label', `Изменить задачу «${task.title}»`);
    card.querySelector('.task__delete').setAttribute('aria-label', `Удалить задачу «${task.title}»`);
    card.classList.toggle('task--done', task.done);
    card.querySelector('.task__addstep').setAttribute('aria-label', `Добавить шаг к задаче «${task.title}»`);
    fillSteps(card, task, stepTemplate);

    const repeat = card.querySelector('.task__repeat');
    repeat.hidden = task.repeat === null;
    repeat.textContent = task.repeat === null ? '' : `↻ ${EVERY[task.repeat]}`;
    const every = card.querySelector('.task__every');
    every.value = task.repeat ?? '';
    every.setAttribute('aria-label', `Повтор задачи «${task.title}»`);

    const today = toDateString(new Date());
    const overdue = isOverdue(task, today);
    const due = card.querySelector('.task__due');
    due.hidden = task.due === null;
    due.textContent = task.due === null ? '' : `${overdue ? 'Просрочено: ' : ''}${formatDue(task.due, today)}`;
    card.classList.toggle('task--overdue', overdue);

    const date = card.querySelector('.task__date');
    // повторное присваивание того же значения сбивает набор даты с клавиатуры
    if (date.value !== (task.due ?? '')) date.value = task.due ?? '';
    date.setAttribute('aria-label', `Срок задачи «${task.title}»`);
    const start = card.querySelector('.task__start');
    if (start.value !== (task.start ?? '')) start.value = task.start ?? '';
    start.setAttribute('aria-label', `Начало задачи «${task.title}»`);
    PRIORITIES.forEach((priority) => card.classList.toggle(`task--${priority}`, priority === task.priority));
  }

  return function render(tasks) {
    const ids = new Set(tasks.map((task) => task.id));
    for (const [id, card] of cards) {
      if (!ids.has(id)) {
        card.remove();
        cards.delete(id);
      }
    }
    tasks.forEach((task, index) => {
      if (!cards.has(task.id)) {
        const created = createCard(task);
        if (known && !known.has(task.id)) {
          created.classList.add('task--enter');
          setTimeout(() => created.classList.remove('task--enter'), ENTER_MS);
        }
        cards.set(task.id, created);
      }
      const card = cards.get(task.id);
      fill(card, task);
      if (listElement.children[index] !== card) listElement.insertBefore(card, listElement.children[index] ?? null);
    });
    known ??= new Set();
    tasks.forEach((task) => known.add(task.id));
  };
}
