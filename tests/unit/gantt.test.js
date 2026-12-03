import { describe, expect, it } from 'vitest';
import { ganttRange, ganttRows, inRange } from '../../assets/scripts/core/gantt.js';
import { addTask, setStart } from '../../assets/scripts/core/tasks.js';

const task = (id, start, due) => ({ id, start, due });
const from = '2026-11-30'; // понедельник

describe('окно диаграммы', () => {
  it('две недели с понедельника той недели, где выбранный день', () => {
    const days = ganttRange('2026-12-03');
    expect(days).toHaveLength(14);
    expect([days[0], days[13]]).toEqual([from, '2026-12-13']);
    expect(ganttRange('2026-12-06')[0]).toBe(from); // воскресенье той же недели
  });
});

describe('полоски', () => {
  const days = ganttRange(from);

  it('считает колонку и длину, сортирует по началу', () => {
    const rows = ganttRows([task('b', '2026-12-04', '2026-12-06'), task('a', '2026-12-01', '2026-12-01')], days);
    expect(rows.map((row) => [row.task.id, row.column, row.span])).toEqual([['a', 2, 1], ['b', 5, 3]]);
  });

  it('обрезает по краям окна и помечает это', () => {
    const [row] = ganttRows([task('a', '2026-11-01', '2027-01-01')], days);
    expect(row).toMatchObject({ column: 1, span: 14, cutStart: true, cutEnd: true });
  });

  it('без начала или с началом позже срока — один день', () => {
    for (const start of [null, '2026-12-09']) {
      expect(ganttRows([task('a', start, '2026-12-02')], days)[0]).toMatchObject({ column: 3, span: 1, start: '2026-12-02' });
    }
  });

  it('без срока и вне окна не показывает', () => {
    expect(inRange(task('a', '2026-12-01', null), days)).toBe(false);
    expect(inRange(task('a', '2026-11-01', '2026-11-29'), days)).toBe(false);
    expect(inRange(task('a', '2026-12-14', '2026-12-20'), days)).toBe(false);
    expect(inRange(task('a', '2026-12-13', '2026-12-20'), days)).toBe(true);
  });
});

describe('дата начала', () => {
  const base = () => [{ ...addTask([], 'x', { id: 'a' })[0], start: '2026-12-01', due: '2026-12-05' }];

  it('меняется и стирается, позже срока не бывает', () => {
    expect(setStart(base(), 'a', '2026-12-02')[0].start).toBe('2026-12-02');
    expect(setStart(base(), 'a', '')[0].start).toBeNull();
    expect(setStart(base(), 'a', '2026-12-09')[0].start).toBe('2026-12-05');
  });

  it('неправильную дату игнорирует', () => {
    const tasks = base();
    expect(setStart(tasks, 'a', '0002-01-01')).toBe(tasks);
  });
});
