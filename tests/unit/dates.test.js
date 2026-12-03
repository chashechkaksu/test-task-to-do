import { describe, expect, it } from 'vitest';
import { addDays, formatDue, isDate, isOverdue } from '../../assets/scripts/core/dates.js';
import { loadTasks } from '../../assets/scripts/core/storage.js';
import { addTask, filterTasks, searchTasks, setDue, toggleTask } from '../../assets/scripts/core/tasks.js';

const today = '2026-12-03';

describe('isDate', () => {
  it.each(['2026-12-03', '2028-02-29'])('принимает %s', (value) => expect(isDate(value)).toBe(true));
  // 0002-.. приходит, пока пользователь ещё набирает год
  it.each(['', null, 5, '2026-02-29', '2026-13-01', '0002-12-03', '03.12.2026'])('отклоняет %j', (value) => {
    expect(isDate(value)).toBe(false);
  });
});

describe('addDays и formatDue', () => {
  it('переходит через границу года', () => expect(addDays('2026-12-31', 1)).toBe('2027-01-01'));

  it.each([
    ['2026-12-03', 'сегодня'],
    ['2026-12-04', 'завтра'],
    ['2026-12-02', 'вчера'],
    ['2026-12-12', 'до 12 декабря'],
    ['2027-01-05', 'до 5 января 2027 г.'],
  ])('%s подписывается как «%s»', (due, text) => expect(formatDue(due, today)).toBe(text));
});

describe('сроки и поиск', () => {
  const make = (items) => items.reduce((list, [id, title, due]) => {
    const next = addTask(list, title, { id, now: new Date(2026, 11, 3) });
    return setDue(next, id, due);
  }, []);
  const tasks = make([
    ['past', 'Ёлку купить', '2026-12-01'],
    ['now', 'Полить цветы', today],
    ['week', 'Отчёт', '2026-12-09'],
    ['later', 'Подарки', '2026-12-10'],
    ['never', 'Без срока', null],
  ]);
  const ids = (list) => list.map((task) => task.id);

  it.each([
    // задачи созданы сегодня, поэтому все с будущим сроком уже «идут»
    ['today', ['now', 'week', 'later']],
    ['week', ['now', 'week', 'later']],
    ['overdue', ['past']],
  ])('вид %s', (view, expected) => expect(ids(filterTasks(tasks, view, today))).toEqual(expected));

  it('выполненная задача не считается просроченной', () => {
    const done = toggleTask(tasks, 'past');
    expect(isOverdue(done[0], today)).toBe(false);
    expect(filterTasks(done, 'overdue', today)).toEqual([]);
  });

  it('не принимает неправильный срок и снимает правильный', () => {
    expect(setDue(tasks, 'now', 'когда-нибудь')).toBe(tasks);
    expect(setDue(tasks, 'now', '')[1].due).toBeNull();
  });

  it('при загрузке отбрасывает неправильный срок', () => {
    const raw = JSON.stringify([{ id: 'a', title: 'Задача', due: 'завтра' }]);
    expect(loadTasks({ getItem: () => raw, setItem: () => {} })[0].due).toBeNull();
  });

  it.each([
    ['елку', ['past']], // без учёта регистра и «ё»
    ['  ОТЧЕТ ', ['week']],
    ['', ['past', 'now', 'week', 'later', 'never']],
    ['нет такого', []],
  ])('поиск %j', (query, expected) => expect(ids(searchTasks(tasks, query))).toEqual(expected));
});

describe('фильтр «завтра»', () => {
  it('без даты начала показывает только задачи со сроком на следующий день, в том числе через границу года', () => {
    const tasks = [{ id: 'a', due: '2026-12-31' }, { id: 'b', due: '2027-01-01' }, { id: 'c', due: null }];
    expect(filterTasks(tasks, 'tomorrow', '2026-12-31').map((task) => task.id)).toEqual(['b']);
  });
});

describe('фильтры по дням совпадают с календарём', () => {
  const today = '2026-12-03';
  const long = { id: 'long', start: today, due: '2026-12-26', done: false };
  const later = { id: 'later', start: '2026-12-20', due: '2026-12-22', done: false };
  const ids = (filter) => filterTasks([long, later], filter, today).map((task) => task.id);

  it('идущая задача видна сегодня, завтра и на неделе, ещё не начатая — нет', () => {
    for (const filter of ['today', 'tomorrow', 'week']) expect(ids(filter)).toEqual(['long']);
  });
});
