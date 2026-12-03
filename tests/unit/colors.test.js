import { describe, expect, it } from 'vitest';
import { DEFAULTS, SETTINGS_KEY, hueColor, loadSettings, saveSettings, toHue } from '../../assets/scripts/core/colors.js';
import { loadTasks } from '../../assets/scripts/core/storage.js';
import { addTask, setColor } from '../../assets/scripts/core/tasks.js';

const fake = (initial = {}) => {
  const data = new Map(Object.entries(initial));
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
};

describe('toHue и hueColor', () => {
  it.each([[0, 0], [359.4, 359], [360, 0], [-30, 330], ['120', 120]])('%j даёт оттенок %i', (value, hue) => {
    expect(toHue(value)).toBe(hue);
  });

  it.each([null, undefined, '', 'red; background: url(x)', NaN, Infinity, true, []])('отбрасывает %j', (value) => {
    expect(toHue(value)).toBeNull();
  });

  it('строит светлый цвет, на котором читается тёмный текст', () => {
    expect(hueColor(200)).toBe('oklch(87% 0.09 200)');
  });
});

describe('настройки цветов', () => {
  it('по умолчанию лавандовая палитра без своих цветов', () => {
    expect(loadSettings(fake())).toEqual(DEFAULTS);
    expect(DEFAULTS).toEqual({ palette: 'lavender', hues: {} });
  });

  it('возвращает сохранённое', () => {
    const storage = fake();
    const settings = { palette: 'mint', hues: { high: 20, none: 300 } };
    expect(saveSettings(storage, settings)).toBe(true);
    expect(loadSettings(storage)).toEqual(settings);
  });

  it.each(['сломано{', 'null', '{"palette":"nope","hues":{"high":"x","чужое":5}}'])('не падает на %j', (raw) => {
    expect(loadSettings(fake({ [SETTINGS_KEY]: raw }))).toEqual(DEFAULTS);
  });

  it('не падает без хранилища', () => {
    expect(loadSettings(null)).toEqual(DEFAULTS);
    expect(saveSettings(null, DEFAULTS)).toBe(false);
  });
});

describe('цвет карточки', () => {
  const tasks = addTask([], 'Задача', { id: 'a', now: new Date(2026, 11, 3) });

  it('ставится и снимается', () => {
    const colored = setColor(tasks, 'a', 45);
    expect(colored[0].color).toBe(45);
    expect(setColor(colored, 'a', null)[0].color).toBeNull();
  });

  it('возвращает тот же список, если цвет не изменился', () => {
    expect(setColor(tasks, 'a', null)).toBe(tasks);
  });

  it('при загрузке отбрасывает посторонние значения', () => {
    const raw = JSON.stringify([{ id: 'a', title: 'Задача', color: 'url(x)' }]);
    expect(loadTasks(fake({ 'todo.tasks': raw }))[0].color).toBeNull();
  });
});
