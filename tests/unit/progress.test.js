import { describe, expect, it } from 'vitest';
import { plantStage } from '../../assets/scripts/core/progress.js';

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
