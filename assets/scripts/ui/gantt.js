// Отрисовка диаграммы Ганта. Название задачи — кнопка, ведущая к её карточке.
import { fullDate } from '../core/calendar.js';
import { hueColor } from '../core/colors.js';
import { addDays, isDate, isOverdue, toDate, toDateString } from '../core/dates.js';
import { ganttRange, ganttRows } from '../core/gantt.js';

const weekday = new Intl.DateTimeFormat('ru', { weekday: 'short' });
const period = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long' });

function element(tag, className, text = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

export function createGantt(section, { onShift, onOpen }) {
  const title = section.querySelector('.gantt__title');
  const head = section.querySelector('.gantt__days');
  const rows = section.querySelector('.gantt__rows');
  const back = section.querySelector('.gantt__today-button');
  let shown = toDateString(new Date());

  section.addEventListener('click', ({ target }) => {
    const button = target.closest('button');
    if (!button) return;
    if (button.dataset.shift) {
      const next = addDays(shown, Number(button.dataset.shift));
      if (isDate(next)) onShift(next);
    }
    if (button === back) {
      onShift(toDateString(new Date()));
      section.querySelector('[data-shift]').focus(); // кнопка скрылась
    }
    if (button.dataset.task) onOpen(button.dataset.task);
  });

  return function render(tasks, day) {
    shown = day;
    const today = toDateString(new Date());
    const days = ganttRange(day);
    title.textContent = `${period.format(toDate(days[0]))} — ${period.format(toDate(days.at(-1)))}`;
    back.hidden = days.includes(today);

    head.replaceChildren(...days.map((value) => {
      const cell = element('span', 'gantt__day');
      cell.classList.toggle('gantt__day--today', value === today);
      cell.classList.toggle('gantt__day--weekend', [0, 6].includes(toDate(value).getDay()));
      cell.append(element('span', 'gantt__weekday', weekday.format(toDate(value))), String(Number(value.slice(8))));
      return cell;
    }));

    const focused = rows.contains(document.activeElement) ? document.activeElement.dataset.task : null;
    rows.replaceChildren(...ganttRows(tasks, days).map(({ task, start, column, span, cutStart, cutEnd }) => {
      const row = element('li', 'gantt__row');
      const name = element('button', 'gantt__name', task.title);
      name.type = 'button';
      name.dataset.task = task.id;
      name.title = task.title;
      name.setAttribute('aria-label', `${task.title}: с ${fullDate(start)} по ${fullDate(task.due)}${task.done ? ', выполнена' : ''}`);

      const track = element('span', 'gantt__track');
      const bar = element('span', 'gantt__bar');
      bar.style.gridColumn = `${column} / span ${span}`;
      bar.style.setProperty('--chip', task.color === null ? `var(--${task.priority})` : hueColor(task.color));
      bar.classList.toggle('gantt__bar--done', task.done);
      bar.classList.toggle('gantt__bar--overdue', isOverdue(task, today));
      bar.classList.toggle('gantt__bar--cut-start', cutStart);
      bar.classList.toggle('gantt__bar--cut-end', cutEnd);
      track.append(bar);
      row.append(name, track);
      return row;
    }));
    if (focused) rows.querySelector(`[data-task="${CSS.escape(focused)}"]`)?.focus();
  };
}
