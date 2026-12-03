import { expect, test } from '@playwright/test';

const errors = [];

test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  await page.clock.setFixedTime(new Date(2026, 11, 3, 12));
  await page.addInitScript(() => {
    if (localStorage.getItem('todo.tasks') === null) localStorage.setItem('todo.tasks', '[]');
  });
  await page.goto('/');
});

test.afterEach(() => expect(errors).toEqual([]));

const add = async (page, title) => {
  await page.getByLabel('Новая задача').fill(title);
  await page.getByLabel('Новая задача').press('Enter');
};
const open = (page) => page.getByRole('button', { name: 'Гант', exact: true }).click();

test('полоска от начала до срока, начало меняется в карточке', async ({ page }) => {
  await add(page, '<b>Отчёт</b> 08.12');
  await add(page, 'Без срока');
  await open(page);

  const row = page.locator('.gantt__row');
  await expect(row).toHaveCount(1);
  await expect(row.locator('.gantt__name')).toHaveText('<b>Отчёт</b>');
  await expect(row.locator('.gantt__name')).toHaveAttribute('aria-label', '<b>Отчёт</b>: с 3 декабря 2026 по 8 декабря 2026');
  await expect(page.locator('.task__title')).toHaveText(['<b>Отчёт</b>']);
  await expect(page.locator('.filters')).toBeHidden();

  await page.getByLabel('Действия с задачей «<b>Отчёт</b>»').click();
  await page.getByLabel('Начало задачи «<b>Отчёт</b>»').fill('2026-12-07');
  await expect(row.locator('.gantt__name')).toHaveAttribute('aria-label', '<b>Отчёт</b>: с 7 декабря 2026 по 8 декабря 2026');

  await row.locator('.gantt__name').click();
  await expect(page.locator('.task__check')).toBeFocused();
});

test('листается по неделям и возвращается к сегодня', async ({ page }) => {
  await add(page, 'Скоро 08.12');
  await open(page);
  const back = page.locator('.gantt__today-button');
  await expect(back).toBeHidden();
  await page.getByRole('button', { name: 'Следующая неделя' }).click();
  await page.getByRole('button', { name: 'Следующая неделя' }).click();
  await expect(page.getByText('В эти две недели задач со сроком нет')).toBeVisible();
  await back.click();
  await expect(page.locator('.gantt__row')).toHaveCount(1);
});

test('на телефоне прокручивается только диаграмма', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await add(page, `${'я'.repeat(100)} 08.12`);
  await open(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
