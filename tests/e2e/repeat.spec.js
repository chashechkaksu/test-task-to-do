import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 3, 12));
  await page.addInitScript(() => {
    if (localStorage.getItem('todo.tasks') === null) localStorage.setItem('todo.tasks', '[]');
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Все', exact: true }).click();
  await page.getByLabel('Новая задача').fill('Полить');
  await page.getByLabel('Новая задача').press('Enter');
  await page.getByLabel('Действия с задачей «Полить»').click();
  await page.getByLabel('Повтор задачи «Полить»').selectOption('day');
});

test('после выполнения появляется следующая задача, это можно отменить', async ({ page }) => {
  await expect(page.locator('.task__repeat')).toHaveText('↻ каждый день');
  await expect(page.locator('.task__due')).toHaveText('сегодня');

  await page.locator('.task__check').check();
  await expect(page.locator('.task')).toHaveCount(2);
  await expect(page.locator('.task').nth(1).locator('.task__due')).toHaveText('завтра');
  await expect(page.locator('.toast__text')).toHaveText('Следующий повтор: завтра');

  await page.getByRole('button', { name: 'Отменить' }).click();
  await expect(page.locator('.task')).toHaveCount(1);
  await expect(page.locator('.task__check')).not.toBeChecked();
  await expect(page.locator('.task__repeat')).toBeVisible();
});

test('повтор сохраняется и выключается', async ({ page }) => {
  await page.reload();
  await expect(page.locator('.task__repeat')).toBeVisible();
  await page.getByLabel('Действия с задачей «Полить»').click();
  await page.getByLabel('Повтор задачи «Полить»').selectOption('');
  await expect(page.locator('.task__repeat')).toBeHidden();
});

test('следующий повтор не мешает цветку расцвести', async ({ page }) => {
  await page.locator('.task__check').check();
  await expect(page.locator('.task')).toHaveCount(2);
  await expect(page.getByRole('status')).toHaveText('Расцвело! Всё сделано');
});
