import { describe, expect, it } from 'vitest';
import { addMonths, monthGrid, tasksByDate } from '../../assets/scripts/core/calendar.js';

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

describe('задачи по дням', () => {
  it('группирует по сроку и пропускает задачи без срока', () => {
    const tasks = [{ id: 'a', due: '2026-12-05' }, { id: 'b', due: null }, { id: 'c', due: '2026-12-05' }];
    const days = tasksByDate(tasks);
    expect(days.get('2026-12-05').map((task) => task.id)).toEqual(['a', 'c']);
    expect(days.size).toBe(1);
  });
});
