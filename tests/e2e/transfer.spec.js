import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('todo.tasks') === null) localStorage.setItem('todo.tasks', '[]');
  });
  await page.goto('/');
  await page.getByLabel('Новая задача').fill('Моя');
  await page.getByLabel('Новая задача').press('Enter');
  await page.getByRole('button', { name: 'Цвета', exact: true }).click();
});

const upload = (page, text) =>
  page.locator('.colors__file').setInputFiles({ name: 'zadachi.json', mimeType: 'application/json', buffer: Buffer.from(text) });

test('выгружает задачи в файл', async ({ page }) => {
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Сохранить в файл' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^zadachi-\d{4}-\d{2}-\d{2}\.json$/);
  const data = JSON.parse(await readFile(await file.path(), 'utf8'));
  expect(data.tasks.map((task) => task.title)).toEqual(['Моя']);
});

test('добавляет задачи из файла, это можно отменить', async ({ page }) => {
  await upload(page, JSON.stringify([{ id: 'x', title: '<b>Из файла</b>' }]));
  await expect(page.locator('.colors')).toBeHidden();
  await expect(page.locator('.task__title')).toHaveText(['Моя', '<b>Из файла</b>']);
  await expect(page.locator('.toast__text')).toHaveText('Добавлено задач: 1');
  await page.getByRole('button', { name: 'Отменить' }).click();
  await expect(page.locator('.task__title')).toHaveText(['Моя']);
});

test('чужой файл не ломает список, тот же файл можно выбрать снова', async ({ page }) => {
  await upload(page, 'привет');
  await expect(page.locator('.colors__message')).toHaveText('Это не файл с задачами.');
  await expect(page.locator('.task__title')).toHaveText(['Моя']);
  await upload(page, '[]');
  await expect(page.locator('.colors__message')).toHaveText('Новых задач в файле нет.');
});
