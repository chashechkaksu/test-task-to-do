import { describe, expect, it } from 'vitest';
import { parseInput } from '../../assets/scripts/core/parse.js';

const today = '2026-12-03'; // четверг
const parse = (text) => parseInput(text, today);

describe('разбор ввода', () => {
  it('срок и приоритет в конце строки', () => {
    expect(parse('купить хлеб завтра !важно')).toEqual({ title: 'купить хлеб', due: '2026-12-04', priority: 'high' });
    expect(parse('Отчёт !средне Сегодня')).toEqual({ title: 'Отчёт', due: '2026-12-03', priority: 'medium' });
    expect(parse('Шкаф !не горит послезавтра')).toEqual({ title: 'Шкаф', due: '2026-12-05', priority: 'low' });
  });

  it.each([
    ['Врач в пятницу', '2026-12-04'],
    ['Врач во вторник', '2026-12-08'],
    ['Врач в четверг', '2026-12-10'], // не сегодня, а через неделю
    ['Врач в воскресенье', '2026-12-06'],
    ['Врач 15.12', '2026-12-15'],
    ['Врач 01.02', '2027-02-01'], // прошедшая дата — в следующем году
    ['Врач 5.3.2028', '2028-03-05'],
  ])('%s', (text, due) => {
    expect(parse(text)).toEqual({ title: 'Врач', due, priority: null });
  });

  it.each([
    'Посмотреть фильм «Завтра была война»',
    'Купить 2 молока',
    'Версия 31.02',
    'Позавтракать',
    'завтра !важно', // без названия разбирать нечего
    'Ура!',
  ])('оставляет как есть: %s', (text) => {
    expect(parse(text)).toEqual({ title: text, due: null, priority: null });
  });
});
