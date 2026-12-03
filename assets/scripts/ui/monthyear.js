// Выбор месяца и года списками, чтобы не листать стрелками по одному месяцу
const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const FIRST_YEAR = 2000; // те же границы, что у полей даты
const LAST_YEAR = 2099;

function createSelect(label, options) {
  const select = document.createElement('select');
  select.className = 'monthyear__select';
  select.setAttribute('aria-label', label);
  select.append(...options.map(([value, text]) => new Option(text, value)));
  return select;
}

// onShift получает, на сколько месяцев перейти; возвращает функцию, показывающую дату
export function createMonthYear(container, onShift) {
  const month = createSelect('Месяц', MONTHS.map((name, index) => [index + 1, name]));
  const years = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, index) => FIRST_YEAR + index);
  const year = createSelect('Год', years.map((value) => [value, value]));
  container.append(month, year);
  let shown = ''; // дата, которая сейчас на экране

  container.addEventListener('change', () => {
    const months = (year.value - Number(shown.slice(0, 4))) * 12 + (month.value - Number(shown.slice(5, 7)));
    onShift(months);
  });

  return (date) => {
    shown = date;
    month.value = Number(date.slice(5, 7));
    year.value = Number(date.slice(0, 4));
  };
}
