// Большой календарь: задачи тянутся от начала до срока. Выбранный день задаёт и показанный месяц.
import { addMonths, dateByKey, fullDate, monthGrid, monthTitle, calendarLanes } from '../core/calendar.js';
import { hueColor } from '../core/colors.js';
import { isDate, isOverdue, toDateString } from '../core/dates.js';
import { createMonthYear } from './monthyear.js';

export function createMonth(section, { onSelect, holidays, onHolidays }) {
  const title = section.querySelector('.month__title');
  const grid = section.querySelector('.month__days');
  let selected = toDateString(new Date());
  let years = []; // годы, попавшие в сетку: на краях месяца их бывает два

  const cells = Array.from({ length: 42 }, () => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'month__day';
    grid.append(button);
    return button;
  });

  const select = (date) => isDate(date) && onSelect(date);
  const focusSelected = () => grid.querySelector('[tabindex="0"]').focus();
  const showMonthYear = createMonthYear(section.querySelector('.monthyear'), (months) => select(addMonths(selected, months)));

  section.addEventListener('click', ({ target }) => {
    const button = target.closest('button');
    if (!button) return;
    if (button.dataset.date) select(button.dataset.date);
    if (button.dataset.shift) select(addMonths(selected, Number(button.dataset.shift)));
    if (button.matches('.month__retry')) {
      Promise.all(years.map(holidays.retry)).then(onHolidays);
      focusSelected();
      onHolidays();
    }
    if (button.matches('.month__today')) {
      select(toDateString(new Date()));
      focusSelected(); // кнопка скрылась, фокус переходит на сегодняшний день
    }
  });

  grid.addEventListener('keydown', (event) => {
    const next = dateByKey(selected, event.key);
    if (!next) return;
    event.preventDefault();
    select(next);
    focusSelected();
  });

  // кусочек полоски; null — пустая строка, чтобы полоски ниже не «подпрыгивали»
  function chip(piece, today) {
    const item = document.createElement('span');
    if (!piece) {
      item.className = 'month__gap';
      return item;
    }
    const { task, starts, ends, label } = piece;
    item.className = 'month__task';
    item.classList.toggle('month__task--from-before', !starts);
    item.classList.toggle('month__task--goes-on', !ends);
    item.classList.toggle('month__task--done', task.done);
    item.classList.toggle('month__task--overdue', isOverdue(task, today));
    item.style.setProperty('--chip', task.color !== null ? hueColor(task.color)
      // белая задача без приоритета потерялась бы на бумаге
      : task.priority === 'none' ? 'color-mix(in srgb, var(--accent) 28%, var(--none))' : `var(--${task.priority})`);
    item.textContent = label ? task.title : '';
    return item;
  }

  function loadHolidays(days) {
    years = [...new Set([days[0], days.at(-1)].map((value) => Number(value.slice(0, 4))))];
    // после ответа календарь перерисовывается; повторных запросов кеш не делает
    years.filter((year) => holidays.status(year) === null).forEach((year) => holidays.load(year).then(onHolidays));

    const states = years.map(holidays.status);
    let message = states.includes('loading') ? 'Загружаем праздники…' : '';
    if (states.includes('error')) message = 'Не удалось загрузить праздники.';
    const status = section.querySelector('.month__status');
    if (status.textContent !== message) status.textContent = message;
    section.querySelector('.month__retry').hidden = !states.includes('error');
  }

  return function render(tasks, date) {
    selected = date;
    const today = toDateString(new Date());
    title.textContent = monthTitle(selected);
    showMonthYear(selected);
    section.querySelector('.month__today').hidden = selected === today;

    const days = monthGrid(selected);
    loadHolidays(days);
    const lanes = calendarLanes(tasks, days);
    days.forEach((value, index) => {
      const cell = cells[index];
      const list = lanes[index].filter(Boolean);
      cell.dataset.date = value;
      cell.disabled = !isDate(value);
      cell.tabIndex = value === selected ? 0 : -1;
      cell.setAttribute('aria-pressed', value === selected);
      const holidayName = holidays.name(value);
      let label = fullDate(value);
      if (holidayName) label += `, праздник: ${holidayName}`;
      if (list.length) label += `, задач: ${list.length}`;
      cell.setAttribute('aria-label', label);
      cell.title = holidayName ?? '';
      cell.classList.toggle('month__day--holiday', holidayName !== null);
      cell.classList.toggle('month__day--other', !value.startsWith(selected.slice(0, 7)));
      cell.classList.toggle('month__day--today', value === today);

      const number = document.createElement('span');
      number.className = 'month__number';
      number.textContent = Number(value.slice(8));
      const count = document.createElement('span');
      count.className = 'month__count';
      count.textContent = list.length || '';
      const holiday = document.createElement('span');
      holiday.className = 'month__holiday';
      holiday.textContent = holidayName ?? '';
      cell.replaceChildren(number, holiday, ...lanes[index].map((piece) => chip(piece, today)), count);
    });
  };
}
