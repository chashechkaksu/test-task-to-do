import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 3, 12));
  await page.addInitScript(() => {
    if (localStorage.getItem('todo.tasks') === null) localStorage.setItem('todo.tasks', '[]');
  });
  await page.goto('/');
});

const field = (page) => page.getByLabel('Новая задача');

test('срок и приоритет берутся из текста, это видно до добавления', async ({ page }) => {
  await field(page).fill('купить хлеб завтра !важно');
  await expect(page.locator('.add__hint-text')).toHaveText('Срок: завтра · Важно');
  await field(page).press('Enter');
  await expect(page.locator('.task__title')).toHaveText(['купить хлеб']);
  await expect(page.locator('.task__due')).toHaveText('завтра');
  await expect(page.locator('.task')).toHaveClass(/task--high/);
  await expect(page.locator('.add__hint')).toBeHidden();
});

test('можно оставить текстом', async ({ page }) => {
  await field(page).fill('Посмотреть Сегодня');
  await page.getByRole('button', { name: 'Оставить текстом' }).click();
  await expect(page.locator('.add__hint')).toBeHidden();
  await expect(field(page)).toBeFocused();
  await field(page).press('Enter');
  await expect(page.locator('.task__title')).toHaveText(['Посмотреть Сегодня']);
  await expect(page.locator('.task__due')).toBeHidden();

  await field(page).fill('Дальше завтра'); // следующая задача снова разбирается
  await expect(page.locator('.add__hint')).toBeVisible();
});
