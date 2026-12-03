import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 3, 12));
  await page.addInitScript(() => {
    if (localStorage.getItem('todo.tasks') === null) localStorage.setItem('todo.tasks', '[]');
  });
  await page.goto('/');
});

const picker = (page) => page.getByRole('dialog', { name: 'Выбор даты' });

test('срок выбирается в своём календаре: мышью и с клавиатуры', async ({ page }) => {
  const field = page.getByLabel('Срок новой задачи');
  const opener = page.locator('.add .date__button');
  await opener.click();
  await expect(picker(page).locator('.picker__title')).toHaveText('Декабрь 2026');
  await picker(page).getByRole('button', { name: '15 декабря 2026' }).click();
  await expect(picker(page)).toBeHidden();
  await expect(field).toHaveValue('2026-12-15');
  await expect(opener).toBeFocused();

  await opener.press('Enter');
  await page.keyboard.press('ArrowDown'); // на неделю вперёд
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(field).toHaveValue('2026-12-23');

  await opener.click();
  await picker(page).getByRole('button', { name: 'Очистить' }).click();
  await expect(field).toHaveValue('');
});

test('срок на карточке меняется из календаря и сохраняется', async ({ page }) => {
  await page.getByLabel('Новая задача').fill('Отчёт');
  await page.getByLabel('Новая задача').press('Enter');
  await page.getByLabel('Действия с задачей «Отчёт»').click();
  await page.locator('.task__date + .date__button').click();
  await picker(page).getByRole('button', { name: 'Следующий месяц' }).click();
  await picker(page).getByRole('button', { name: '5 января 2027', exact: true }).click();
  await expect(page.locator('.task__due')).toHaveText('до 5 января 2027 г.');
  await expect(page.locator('.task__menu')).toHaveAttribute('open', '');
  await page.reload();
  await expect(page.locator('.task__due')).toHaveText('до 5 января 2027 г.');
});

test('календарь помещается на узком экране', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await page.locator('.add .date__button').click();
  const box = await picker(page).boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  expect(box.y + box.height).toBeLessThanOrEqual(600);
});

test('Esc в открытом списке приоритетов не закрывает меню карточки', async ({ page }) => {
  await page.getByLabel('Новая задача').fill('Отчёт');
  await page.getByLabel('Новая задача').press('Enter');
  await page.getByLabel('Действия с задачей «Отчёт»').click();
  await page.getByLabel('Приоритет задачи «Отчёт»').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.task__menu')).toHaveAttribute('open', '');
});

test('месяц и год выбираются из списков, в своём календаре и в большом', async ({ page }) => {
  await page.locator('.add .date__button').click();
  await picker(page).getByLabel('Год', { exact: true }).selectOption('2028');
  await picker(page).getByLabel('Месяц', { exact: true }).selectOption({ label: 'Март' });
  await expect(picker(page)).toBeVisible();
  await picker(page).getByRole('button', { name: '8 марта 2028', exact: true }).click();
  await expect(page.getByLabel('Срок новой задачи')).toHaveValue('2028-03-08');

  await page.getByRole('button', { name: 'Календарь', exact: true }).click();
  const month = page.locator('.month');
  await month.getByLabel('Год', { exact: true }).selectOption('2027');
  await month.getByLabel('Месяц', { exact: true }).selectOption({ label: 'Май' });
  await expect(month.locator('.month__title')).toHaveText('Май 2027');
  await expect(month.getByLabel('Год', { exact: true })).toHaveValue('2027');
});

test('список месяцев открывается внутри календаря и не закрывает его', async ({ page }) => {
  await page.locator('.add .date__button').click();
  await picker(page).getByLabel('Месяц', { exact: true }).click();
  await page.getByRole('option', { name: 'Июнь' }).click();
  await expect(picker(page)).toBeVisible();
  await expect(picker(page).locator('.picker__title')).toHaveText('Июнь 2026');
});
