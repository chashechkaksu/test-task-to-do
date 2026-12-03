import { describe, expect, it, vi } from 'vitest';
import { createHolidays, parseHolidays } from '../../assets/scripts/core/holidays.js';

const item = (date, name, holidayTypes = ['Public']) => ({ date, name, holidayTypes });
const ok = (data) => async () => ({ ok: true, json: async () => data });

describe('разбор ответа', () => {
  it('переводит названия, незнакомое оставляет как есть', () => {
    const days = parseHolidays([item('2026-05-09', 'Victory Day'), item('2026-06-01', 'New Day')]);
    expect([...days]).toEqual([['2026-05-09', 'День Победы'], ['2026-06-01', 'New Day']]);
  });

  it('пропускает мусор и неофициальные дни, не массив считает ошибкой', () => {
    const days = parseHolidays([null, item('вчера', 'A'), item('2026-01-01', 5), item('2026-02-14', 'B', ['Observance'])]);
    expect(days.size).toBe(0);
    expect(() => parseHolidays({})).toThrow();
  });
});

describe('загрузка', () => {
  it('запрашивает год один раз и сообщает состояние', async () => {
    const fetchFn = vi.fn(ok([item('2026-05-09', 'Victory Day')]));
    const holidays = createHolidays({ fetchFn });
    const first = holidays.load(2026);
    expect(holidays.status(2026)).toBe('loading');
    await Promise.all([first, holidays.load(2026)]);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(fetchFn.mock.calls[0][0]).toBe('https://date.nager.at/api/v4/Holidays/RU/2026');
    expect(holidays.status(2026)).toBe('ready');
    expect(holidays.name('2026-05-09')).toBe('День Победы');
    expect(holidays.name('2026-05-10')).toBeNull();
  });

  it.each([
    ['нет сети', async () => { throw new TypeError('offline'); }],
    ['ошибка сервера', async () => ({ ok: false, status: 500 })],
  ])('%s: состояние error, повторный запрос помогает', async (_, fail) => {
    const fetchFn = vi.fn(ok([])).mockImplementationOnce(fail);
    const holidays = createHolidays({ fetchFn });
    await holidays.load(2026);
    expect(holidays.status(2026)).toBe('error');
    await holidays.load(2026);
    expect(holidays.status(2026)).toBe('error'); // сама по себе не повторяет
    await holidays.retry(2026);
    expect(holidays.status(2026)).toBe('ready');
  });
});
