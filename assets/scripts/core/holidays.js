// Праздники России из открытого API date.nager.at. В запросе уходит только год.
import { isDate } from './dates.js';

const URL_BASE = 'https://date.nager.at/api/v4/Holidays/RU/';
const TIMEOUT_MS = 8000;

// API отдаёт названия только по-английски
const NAMES = {
  "New Year's Day": 'Новый год',
  'New Year holiday': 'Новогодние каникулы',
  'Christmas Day (Orthodox)': 'Рождество',
  'Defender of the Fatherland Day': 'День защитника Отечества',
  "International Women's Day": 'Международный женский день',
  'Labour Day': 'Праздник Весны и Труда',
  'Victory Day': 'День Победы',
  'Russia Day': 'День России',
  'Unity Day': 'День народного единства',
};

// дата -> название; всё непонятное в ответе пропускается
export function parseHolidays(data) {
  if (!Array.isArray(data)) throw new TypeError('Ожидался список праздников');
  return new Map(data
    .filter((item) => isDate(item?.date) && typeof item.name === 'string' && item.holidayTypes?.includes('Public'))
    .map((item) => [item.date, NAMES[item.name] ?? item.name]));
}

// Кеш по годам. fetchFn передаётся параметром, чтобы тестировать без сети.
export function createHolidays({ fetchFn = (...args) => fetch(...args) } = {}) {
  const years = new Map(); // год -> { status, days, request }

  function start(year) {
    const entry = { status: 'loading', days: new Map() };
    years.set(year, entry);
    entry.request = (async () => {
      try {
        const response = await fetchFn(`${URL_BASE}${year}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
        if (!response.ok) throw new Error(`Ответ ${response.status}`);
        entry.days = parseHolidays(await response.json());
        entry.status = 'ready';
      } catch {
        entry.status = 'error';
      }
    })();
    return entry.request;
  }

  return {
    load: (year) => years.get(year)?.request ?? start(year),
    retry: (year) => (years.get(year)?.status === 'error' ? start(year) : Promise.resolve()),
    status: (year) => years.get(year)?.status ?? null,
    name: (date) => years.get(Number(date.slice(0, 4)))?.days.get(date) ?? null,
  };
}
