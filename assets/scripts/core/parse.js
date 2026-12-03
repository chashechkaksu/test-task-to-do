// Разбор строки «купить хлеб завтра !важно».
// Понимаются только слова в конце строки, чтобы не портить названия.
import { addDays, isDate, toDate } from './dates.js';

const PRIORITY_WORDS = { '!важно': 'high', '!средне': 'medium', '!не горит': 'low' };
const DAY_WORDS = { сегодня: 0, завтра: 1, послезавтра: 2 };
// с воскресенья, как в Date.getDay()
const WEEKDAYS = ['воскресенье', 'понедельник', 'вторник', 'среду', 'четверг', 'пятницу', 'субботу'];

// каждое правило: что искать в конце строки и что из этого получить
const RULES = [
  [/(!важно|!средне|!не горит)$/i, 'priority', ([word]) => PRIORITY_WORDS[word.toLowerCase()]],
  [/(сегодня|послезавтра|завтра)$/i, 'due', ([word], today) => addDays(today, DAY_WORDS[word.toLowerCase()])],
  [new RegExp(`во? (${WEEKDAYS.join('|')})$`, 'i'), 'due', ([, name], today) => {
    const shift = (WEEKDAYS.indexOf(name.toLowerCase()) - toDate(today).getDay() + 7) % 7;
    return addDays(today, shift || 7);
  }],
  [/(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?$/, 'due', ([, day, month, year], today) => {
    const date = (y) => `${y}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    const current = Number(today.slice(0, 4));
    const value = year ? date(year) : date(date(current) < today ? current + 1 : current);
    return isDate(value) ? value : null;
  }],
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
