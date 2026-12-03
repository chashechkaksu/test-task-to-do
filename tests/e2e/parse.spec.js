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
  await expect(page.locator('.task__due')).toHaveText('сегодня'); // дата из названия не разбиралась

  await field(page).fill('Дальше завтра'); // следующая задача снова разбирается
  await expect(page.locator('.add__hint')).toBeVisible();
});

test('подсказка дописывает дату одним нажатием', async ({ page }) => {
  const chips = page.locator('.add__chip');
  await expect(chips).toHaveCount(0);
  await field(page).fill('Врач 15');
  await expect(chips).toHaveText(['15 декабря', '15 января']);
  await chips.first().click();
  await expect(field(page)).toHaveValue('Врач 15 декабря');
  await expect(field(page)).toBeFocused();
  await expect(chips).toHaveCount(0);
  await expect(page.locator('.add__hint-text')).toHaveText('Срок: до 15 декабря');
  await field(page).press('Enter');
  await expect(page.locator('.task__due')).toHaveText('до 15 декабря');
});

test('если срок уже выбран в поле, подсказки не мешают', async ({ page }) => {
  await page.getByLabel('Срок новой задачи').fill('2026-12-20');
  await field(page).fill('Врач');
  await expect(page.locator('.add__chip')).toHaveCount(0);
});
