import { describe, expect, it } from 'vitest';
import { countedTasks, plantStage } from '../../assets/scripts/core/progress.js';

const list = (done, total) => Array.from({ length: total }, (_, i) => ({ done: i < done }));

describe('plantStage', () => {
  it.each([
    [0, 0, 0], // пустой список не расцветает
    [0, 4, 0],
    [1, 4, 1],
    [2, 4, 2],
    [3, 4, 3],
    [4, 4, 4],
    [1, 1, 4],
    [99, 100, 3], // цветок только когда сделано всё
    [1, 100, 1],
  ])('сделано %i из %i даёт этап %i', (done, total, stage) => {
    expect(plantStage(list(done, total))).toBe(stage);
  });
});

describe('повторы и цветок', () => {
  const today = '2026-12-03';
  const done = { done: true, repeat: null, due: today };
  const next = (due) => ({ done: false, repeat: 'day', copy: true, due });

  it('будущий повтор не мешает расцвести', () => {
    expect(plantStage([done, next('2026-12-04')], today)).toBe(4);
    expect(countedTasks([done, next('2026-12-04')], today)).toEqual([done]);
  });

  it('обычная будущая задача с повтором считается', () => {
    expect(plantStage([done, { done: false, repeat: 'month', due: '2026-12-26' }], today)).toBe(2);
  });

  it('повтор на сегодня и просроченный считаются', () => {
    expect(plantStage([done, next(today)], today)).toBe(2);
    expect(plantStage([done, next('2026-12-01')], today)).toBe(2);
  });
});
