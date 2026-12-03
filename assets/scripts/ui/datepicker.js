// Свой календарь для полей даты. Само поле остаётся обычным <input type="date">:
// дату можно набрать с клавиатуры, а на телефоне открывается системный выбор.
import { addMonths, monthGrid } from '../core/calendar.js';
import { addDays, isDate, toDate, toDateString } from '../core/dates.js';

const KEYS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
const monthName = new Intl.DateTimeFormat('ru', { month: 'long' });
const dayName = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long', year: 'numeric' });

export function createDatePicker(panel) {
  const title = panel.querySelector('.picker__title');
  const grid = panel.querySelector('.picker__days');
  let input = null;
  let opener = null;
  let current = null; // день, на котором стоит фокус

  const days = Array.from({ length: 42 }, () => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'picker__day';
    grid.append(button);
    return button;
  });

  function render() {
    const today = toDateString(new Date());
    const month = current.slice(0, 7);
    const name = monthName.format(toDate(current));
    title.textContent = `${name[0].toUpperCase()}${name.slice(1)} ${current.slice(0, 4)}`;
    monthGrid(current).forEach((value, index) => {
      const button = days[index];
      button.dataset.date = value;
      button.textContent = Number(value.slice(8));
      button.disabled = !isDate(value);
      button.tabIndex = value === current ? 0 : -1;
      button.setAttribute('aria-label', dayName.format(toDate(value)).replace(' г.', ''));
      button.setAttribute('aria-pressed', value === input.value);
      button.classList.toggle('picker__day--other', !value.startsWith(month));
      button.classList.toggle('picker__day--today', value === today);
    });
  }

  const focusCurrent = () => grid.querySelector('[tabindex="0"]').focus();

  function move(next) {
    if (!isDate(next)) return;
    current = next;
    render();
  }

  // под кнопкой, а если не помещается — над ней; за края экрана не выходит
  function place() {
    const anchor = opener.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = panel;
    const below = anchor.bottom + 6;
    const top = below + height <= innerHeight ? below : anchor.top - height - 6;
    panel.style.top = `${Math.max(8, Math.min(top, innerHeight - height - 8))}px`;
    panel.style.left = `${Math.max(8, Math.min(anchor.right - width, document.documentElement.clientWidth - width - 8))}px`;
  }

  function choose(value) {
    input.value = value;
    panel.hidePopover();
    opener.focus();
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  panel.addEventListener('click', ({ target }) => {
    const button = target.closest('button');
    if (!button) return;
    if (button.dataset.date) choose(button.dataset.date);
    if (button.dataset.shift) move(addMonths(current, Number(button.dataset.shift)));
    if (button.matches('.picker__today')) choose(toDateString(new Date()));
    if (button.matches('.picker__clear')) choose('');
  });

  grid.addEventListener('keydown', (event) => {
    let next = null;
    if (event.key in KEYS) next = addDays(current, KEYS[event.key]);
    if (event.key === 'PageUp') next = addMonths(current, -1);
    if (event.key === 'PageDown') next = addMonths(current, 1);
    if (!next) return;
    event.preventDefault();
    move(next);
    focusCurrent();
  });

  // окно привязано к кнопке, поэтому при прокрутке и смене размера закрывается
  const close = () => panel.matches(':popover-open') && panel.hidePopover();
  addEventListener('scroll', close, { passive: true });
  addEventListener('resize', close);

  return function open(field, button) {
    input = field;
    opener = button;
    current = isDate(field.value) ? field.value : toDateString(new Date());
    render();
    panel.showPopover();
    place();
    focusCurrent();
  };
}
