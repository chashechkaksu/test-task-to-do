import { describe, expect, it } from 'vitest';
import { addMonths, monthGrid, calendarLanes, coversDay } from '../../assets/scripts/core/calendar.js';

describe('сетка календаря', () => {
  it('шесть недель с понедельника, соседние месяцы по краям', () => {
    const days = monthGrid('2026-12-03');
    expect(days).toHaveLength(42);
    expect(days[0]).toBe('2026-11-30');
    expect(days[1]).toBe('2026-12-01');
    expect(days[41]).toBe('2027-01-10');
  });

  it('месяц, начинающийся в воскресенье и в понедельник', () => {
    expect(monthGrid('2026-11-15')[0]).toBe('2026-10-26');
    expect(monthGrid('2027-02-01')[0]).toBe('2027-02-01');
  });

  it('листает месяцы, 31-е становится последним днём', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
    expect(addMonths('2026-12-03', 1)).toBe('2027-01-03');
    expect(addMonths('2026-01-15', -1)).toBe('2025-12-15');
  });
});

describe('задачи тянутся от начала до срока', () => {
  const task = (id, start, due) => ({ id, start, due });
  const days = monthGrid('2026-12-03');
  const at = (lanes, date) => lanes[days.indexOf(date)].map((item) => item?.task.id ?? '-').join('');

  it('задача занимает все свои дни, без начала или с поздним началом — только срок', () => {
    expect(coversDay(task('a', '2026-12-03', '2026-12-29'), '2026-12-15')).toBe(true);
    expect(coversDay(task('a', '2026-12-03', '2026-12-29'), '2026-12-30')).toBe(false);
    expect(coversDay(task('a', null, '2026-12-05'), '2026-12-04')).toBe(false);
    expect(coversDay(task('a', '2026-12-09', '2026-12-05'), '2026-12-05')).toBe(true);
    expect(coversDay(task('a', '2026-12-01', null), '2026-12-01')).toBe(false);
  });

  it('полоска держится в одной строке всю неделю', () => {
    const lanes = calendarLanes([task('b', '2026-12-02', '2026-12-04'), task('a', '2026-12-01', '2026-12-02'), task('c', '2026-12-04', '2026-12-04')], days);
    expect(at(lanes, '2026-12-01')).toBe('a');
    expect(at(lanes, '2026-12-02')).toBe('ab');
    expect(at(lanes, '2026-12-03')).toBe('-b');
    expect(at(lanes, '2026-12-04')).toBe('cb'); // освободившаяся строка занимается снова
  });

  it('помечает начало и конец, на новой неделе подписывает заново', () => {
    const lanes = calendarLanes([task('a', '2026-12-05', '2026-12-08')], days);
    const piece = (date) => lanes[days.indexOf(date)][0];
    expect(piece('2026-12-05')).toMatchObject({ starts: true, ends: false, label: true });
    expect(piece('2026-12-06')).toMatchObject({ starts: false, ends: false, label: false });
    expect(piece('2026-12-07')).toMatchObject({ starts: false, label: true });
    expect(piece('2026-12-08')).toMatchObject({ ends: true });
  });
});
