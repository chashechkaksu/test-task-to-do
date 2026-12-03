// Разбор строки «купить хлеб завтра важно» («!» перед приоритетом можно не писать).
// Понимаются только слова в конце строки, чтобы не портить названия.
import { addDays, isDate, toDate } from './dates.js';

const PRIORITY_WORDS = { важно: 'high', средне: 'medium', 'не горит': 'low' };
const DAY_WORDS = { сегодня: 0, завтра: 1, послезавтра: 2 };
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

// дата из числа, номера месяца и года; без года берётся ближайшая будущая
function nearest(day, month, year, today) {
  const date = (y) => `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const current = Number(today.slice(0, 4));
  const value = year ? date(year) : date(date(current) < today ? current + 1 : current);
  return isDate(value) ? value : null;
}

// с воскресенья, как в Date.getDay()
const WEEKDAYS = ['воскресенье', 'понедельник', 'вторник', 'среду', 'четверг', 'пятницу', 'субботу'];

// каждое правило: что искать в конце строки и что из этого получить
const RULES = [
  [/!?(важно|средне|не горит)$/i, 'priority', ([, word]) => PRIORITY_WORDS[word.toLowerCase()]],
  [/(сегодня|послезавтра|завтра)$/i, 'due', ([word], today) => addDays(today, DAY_WORDS[word.toLowerCase()])],
  [new RegExp(`во? (${WEEKDAYS.join('|')})$`, 'i'), 'due', ([, name], today) => {
    const shift = (WEEKDAYS.indexOf(name.toLowerCase()) - toDate(today).getDay() + 7) % 7;
    return addDays(today, shift || 7);
  }],
  [/(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?$/, 'due', ([, day, month, year], today) => nearest(day, month, year, today)],
  [new RegExp(`(?:до )?(\\d{1,2}) (${MONTHS.join('|')})(?: (\\d{4}))?$`, 'i'), 'due',
    ([, day, month, year], today) => nearest(day, MONTHS.indexOf(month.toLowerCase()) + 1, year, today)],
  [/через (?:(\d{1,3}) )?(день|дня|дней|неделю|недели|недель)$/i, 'due',
    ([, count = 1, unit], today) => addDays(today, Number(count) * (unit.toLowerCase().startsWith('нед') ? 7 : 1))],
];

export function parseInput(text, today) {
  const found = { due: null, priority: null };
  let rest = text.trim();
  let matched = true;

  while (matched) {
    matched = RULES.some(([pattern, field, read]) => {
      const match = found[field] === null && rest.match(pattern);
      // слово должно стоять отдельно: «позавтракать» и «Ура!» не трогаем
      if (!match || (match.index > 0 && rest[match.index - 1] !== ' ')) return false;
      const value = read(match, today);
      if (value === null) return false;
      found[field] = value;
      rest = rest.slice(0, match.index).trim();
      return true;
    });
  }

  return rest ? { title: rest, ...found } : { title: text.trim(), due: null, priority: null };
}

// Подсказки, как над клавиатурой телефона: каждая — готовая строка поля и подпись кнопки
export function suggestDates(text, today) {
  const line = text.trimEnd();
  if (!line || parseInput(line, today).due) return [];
  const option = (before, label) => ({ text: `${before}${label}`, label });

  // «Врач 15» или «Врач 15 дек»
  const match = line.match(/^(.*\s)(\d{1,2})(?: ([а-я]+))?$/i);
  if (match) {
    const [, before, day, start = ''] = match;
    const first = Number(today.slice(5, 7)) - 1;
    // месяцы по порядку, начиная с ближайшего, где это число ещё впереди
    return Array.from({ length: 13 }, (_, i) => first + i)
      .map((index) => ({ month: index % 12, year: Number(today.slice(0, 4)) + Math.floor(index / 12) }))
      .filter(({ month, year }) => {
        const value = nearest(day, month + 1, year, today);
        return value !== null && value >= today;
      })
      .map(({ month }) => MONTHS[month])
      .filter((name, index, list) => name.startsWith(start.toLowerCase()) && list.indexOf(name) === index)
      .slice(0, 2)
      .map((name) => option(before, `${Number(day)} ${name}`));
  }
  // начатое слово: «Врач зав» → «завтра»; у обычного текста подсказок нет
  const [, before, start] = line.match(/^(.*?)([а-я]*)$/i);
  if (start.length < 3 || (before && !before.endsWith(' '))) return [];
  return ['сегодня', 'завтра', 'послезавтра', 'через неделю']
    .filter((word) => word.startsWith(start.toLowerCase()))
    .map((word) => option(before, word));
}
