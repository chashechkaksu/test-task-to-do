import { describe, expect, it } from 'vitest';
import { filterCommands, hotkeyFor } from '../../assets/scripts/core/commands.js';

const key = (code, extra = {}) => ({ code, key: '', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...extra });

describe('горячие клавиши', () => {
  it('Ctrl+K и Cmd+K открывают окно в любой раскладке и даже при наборе текста', () => {
    expect(hotkeyFor(key('KeyK', { ctrlKey: true, key: 'л' }), true)).toBe('menu');
    expect(hotkeyFor(key('KeyK', { metaKey: true, key: 'k' }))).toBe('menu');
  });

  it('одиночные клавиши работают по физической клавише', () => {
    expect(hotkeyFor(key('KeyN', { key: 'т' }))).toBe('new');
    expect(hotkeyFor(key('Slash', { key: '.' }))).toBe('search');
    expect(hotkeyFor(key('Digit1'))).toBe('board');
    expect(hotkeyFor(key('Digit2'))).toBe('month');
    expect(hotkeyFor(key('Slash', { shiftKey: true }))).toBe('menu');
    expect(hotkeyFor(key('Digit7', { shiftKey: true, key: '?' }))).toBe('menu');
  });

  it('молчат при наборе текста и вместе с модификаторами', () => {
    expect(hotkeyFor(key('KeyN'), true)).toBeNull();
    expect(hotkeyFor(key('KeyN', { ctrlKey: true }))).toBeNull();
    expect(hotkeyFor(key('Digit1', { altKey: true }))).toBeNull();
    expect(hotkeyFor(key('KeyK', { ctrlKey: true, shiftKey: true }))).toBeNull();
    expect(hotkeyFor(key('KeyZ'))).toBeNull();
  });
});

describe('поиск действий', () => {
  const commands = [{ name: 'Новая задача' }, { name: 'Показать выполненные' }, { name: 'Открыть календарь' }];

  it('ищет по всем словам без учёта регистра', () => {
    expect(filterCommands(commands, '  КАЛЕНДАРЬ откр ')).toEqual([commands[2]]);
    expect(filterCommands(commands, 'выполненные')).toEqual([commands[1]]);
    expect(filterCommands(commands, '')).toEqual(commands);
    expect(filterCommands(commands, 'абв')).toEqual([]);
  });
});

describe('клавиши фильтров и цветов', () => {
  const press = (code) => hotkeyFor({ code, key: '', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false });

  it('цифры 3–9 — фильтры по порядку, C — цвета', () => {
    expect([3, 4, 5, 6, 7, 8, 9].map((n) => press(`Digit${n}`))).toEqual(['all', 'active', 'done', 'today', 'tomorrow', 'week', 'overdue']);
    expect(press('KeyC')).toBe('colors');
  });
});
