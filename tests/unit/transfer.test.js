import { describe, expect, it } from 'vitest';
import { addTask } from '../../assets/scripts/core/tasks.js';
import { exportData, mergeTasks, readData } from '../../assets/scripts/core/transfer.js';

const tasks = () => addTask(addTask([], 'Раз', { id: 'a' }), 'Два', { id: 'b' });

describe('экспорт и импорт', () => {
  it('что выгрузили, то и читается', () => {
    const mine = tasks();
    expect(readData(exportData(mine))).toEqual(mine);
  });

  it('понимает и простой массив, битые записи и дубли отбрасывает', () => {
    const text = JSON.stringify([{ id: 'a', title: 'Ок' }, { id: 'a', title: 'Дубль' }, { title: 'без id' }, null]);
    expect(readData(text).map((task) => task.title)).toEqual(['Ок']);
  });

  it.each(['не json', '{}', '"строка"', 'null', '{"tasks": 5}'])('чужой файл — ошибка: %s', (text) => {
    expect(() => readData(text)).toThrow();
  });

  it('добавляет только новые задачи в конец и не трогает свои', () => {
    const mine = tasks();
    const file = addTask(addTask([], 'Чужая версия', { id: 'a' }), 'Три', { id: 'c' });
    const next = mergeTasks(mine, file);
    expect(next.map((task) => task.title)).toEqual(['Раз', 'Два', 'Три']);
    expect(next.at(-1).order).toBe(2);
    expect(mergeTasks(mine, mine)).toBe(mine);
  });
});
