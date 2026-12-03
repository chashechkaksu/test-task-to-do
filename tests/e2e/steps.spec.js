import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('todo.tasks') === null) localStorage.setItem('todo.tasks', '[]');
  });
  await page.goto('/');
  await page.getByLabel('Новая задача').fill('Переезд');
  await page.getByLabel('Новая задача').press('Enter');
});

const addFirst = async (page) => {
  await page.getByLabel('Действия с задачей «Переезд»').click();
  await page.getByRole('button', { name: 'Добавить шаг к задаче «Переезд»' }).click();
};

test('шаги добавляются, отмечаются, удаляются и переживают перезагрузку', async ({ page }) => {
  const field = page.getByLabel('Новый шаг задачи «Переезд»');
  await expect(field).toBeHidden();
  await addFirst(page);
  await expect(field).toBeFocused();
  for (const title of ['Коробки', '<b>Машина</b>', '   ']) {
    await field.fill(title);
    await field.press('Enter');
  }
  await expect(page.locator('.steps__title')).toHaveText(['Коробки', '<b>Машина</b>']);

  await page.getByRole('checkbox', { name: 'Коробки' }).check();
  await expect(page.locator('.steps__count')).toHaveText('Шаги: 1 из 2');
  await expect(page.getByRole('checkbox', { name: 'Переезд' })).not.toBeChecked();

  await page.reload();
  await page.locator('.steps__summary').click();
  await expect(page.getByRole('checkbox', { name: 'Коробки' })).toBeChecked();
  await page.getByRole('button', { name: 'Удалить шаг «Коробки»' }).click();
  await expect(page.locator('.steps__count')).toHaveText('Шаги: 0 из 1');
  await expect(page.getByRole('button', { name: 'Удалить шаг «<b>Машина</b>»' })).toBeFocused();
});

test('длинный шаг не ломает вёрстку на телефоне', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await addFirst(page);
  const field = page.getByLabel('Новый шаг задачи «Переезд»');
  await field.fill('я'.repeat(200));
  await field.press('Enter');
  const overflow = await page.locator('.task').evaluate((card) => card.scrollWidth - card.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
