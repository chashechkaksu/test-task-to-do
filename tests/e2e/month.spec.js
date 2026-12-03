import { expect, test } from '@playwright/test';

const errors = [];

const HOLIDAYS = 'https://date.nager.at/**';
const holiday = { date: '2026-12-31', name: "New Year's Day", holidayTypes: ['Public'] };

test.beforeEach(async ({ page }) => {
  await page.route(HOLIDAYS, (route) => route.fulfill({ json: route.request().url().endsWith('2026') ? [holiday] : [] }));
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
const month = (page) => page.locator('.month');
const day = (page, name) => month(page).getByRole('button', { name: new RegExp(`^${name}`) });

test('календарь показывает задачи по срокам, а под ним карточки выбранного дня', async ({ page }) => {
  await page.getByLabel('Срок новой задачи').fill('2026-12-15');
  await add(page, '<i>Врач</i>');
  await add(page, 'Сегодняшняя');
  await expect(month(page)).toBeHidden();

  await page.getByRole('button', { name: 'Календарь', exact: true }).click();
  await expect(page.locator('.month__title')).toHaveText('Декабрь 2026');
  await expect(page.locator('.filters')).toBeHidden();
  // задача тянется с сегодняшнего дня до срока
  await expect(page.locator('.task__title')).toHaveText(['<i>Врач</i>', 'Сегодняшняя']);
  await expect(day(page, '10 декабря').locator('.month__task')).toHaveCount(1);
  await expect(day(page, '16 декабря').locator('.month__task')).toHaveCount(0);
  await expect(day(page, '15 декабря')).toHaveAttribute('aria-label', '15 декабря 2026, задач: 1');
  await expect(day(page, '3 декабря').locator('.month__task')).toHaveText(['<i>Врач</i>', 'Сегодняшняя']);

  await day(page, '15 декабря').click();
  await expect(page.locator('.task__title')).toHaveText(['<i>Врач</i>']);
  await expect(page.getByLabel('Срок новой задачи')).toHaveValue('2026-12-15');
  await add(page, 'Аптека');
  await expect(page.locator('.task__title')).toHaveText(['<i>Врач</i>', 'Аптека']);
  await expect(page.getByLabel('Срок новой задачи')).toHaveValue('2026-12-15');

  await page.getByRole('button', { name: 'Задачи', exact: true }).click();
  await expect(page.locator('.task')).toHaveCount(3);
  await expect(page.getByLabel('Срок новой задачи')).toHaveValue('');
});

test('по дням и месяцам можно ходить с клавиатуры', async ({ page }) => {
  await page.getByRole('button', { name: 'Календарь', exact: true }).click();
  await day(page, '3 декабря').focus();
  await page.keyboard.press('ArrowDown');
  await expect(day(page, '10 декабря')).toBeFocused();
  await expect(day(page, '10 декабря')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('PageDown');
  await expect(page.locator('.month__title')).toHaveText('Январь 2027');
  await month(page).getByRole('button', { name: 'Предыдущий месяц' }).click();
  await expect(page.locator('.month__title')).toHaveText('Декабрь 2026');
  await month(page).getByRole('button', { name: 'Следующий месяц' }).click();
  await month(page).getByRole('button', { name: 'Переключиться на сегодня' }).click();
  await expect(day(page, '3 декабря')).toHaveAttribute('aria-pressed', 'true');
});

test('задача из календаря с пустым полем срока попадает на сегодня', async ({ page }) => {
  await page.getByRole('button', { name: 'Календарь', exact: true }).click();
  await page.getByLabel('Срок новой задачи').fill('');
  await add(page, 'Когда-нибудь');
  await expect(day(page, '3 декабря')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.task__title')).toHaveText(['Когда-нибудь']);
});

test('календарь помещается на телефоне', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.getByLabel('Срок новой задачи').fill('2026-12-15');
  await add(page, 'я'.repeat(100));
  await page.getByRole('button', { name: 'Календарь', exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const width = await month(page).evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(width).toBeLessThanOrEqual(1);
});

test('кнопка «Сегодня» видна, только когда выбран другой день', async ({ page }) => {
  await page.getByRole('button', { name: 'Календарь', exact: true }).click();
  const back = month(page).locator('.month__today');
  await expect(back).toBeHidden();
  await month(page).getByRole('button', { name: 'Следующий месяц' }).click();
  await expect(back).toHaveText('Переключиться на сегодня');
  await back.click();
  await expect(back).toBeHidden();
  await expect(day(page, '3 декабря')).toBeFocused();
});

test('праздники отмечены в календаре и названы у выбранного дня', async ({ page }) => {
  await page.getByRole('button', { name: 'Календарь', exact: true }).click();
  const cell = day(page, '31 декабря');
  await expect(cell).toHaveAttribute('aria-label', '31 декабря 2026, праздник: Новый год');
  await expect(cell.locator('.month__holiday')).toHaveText('Новый год');
  await cell.click();
  await expect(page.locator('.month__selected')).toHaveText('Задачи на 31 декабря 2026 · Новый год');
});

test('без сети: сообщение, повтор и работающий список', async ({ page }) => {
  await page.unroute(HOLIDAYS);
  await page.route(HOLIDAYS, (route) => route.abort());
  await page.getByRole('button', { name: 'Календарь', exact: true }).click();
  await expect(page.getByText('Не удалось загрузить праздники')).toBeVisible();
  await add(page, 'Всё равно работает');
  await expect(page.locator('.task__title')).toHaveText(['Всё равно работает']);

  await page.unroute(HOLIDAYS);
  await page.route(HOLIDAYS, (route) => route.fulfill({ json: [holiday] }));
  await page.getByRole('button', { name: 'Повторить' }).click();
  await expect(page.getByText('Не удалось загрузить праздники')).toBeHidden();
  await expect(day(page, '31 декабря')).toHaveClass(/month__day--holiday/);
});

test('начало задачи меняется в карточке, полоска укорачивается', async ({ page }) => {
  await page.getByLabel('Срок новой задачи').fill('2026-12-10');
  await add(page, 'Отчёт');
  await page.getByRole('button', { name: 'Календарь', exact: true }).click();
  await expect(month(page).locator('.month__task')).toHaveCount(8);
  await page.getByLabel('Действия с задачей «Отчёт»').click();
  await page.getByLabel('Начало задачи «Отчёт»').fill('2026-12-09');
  await day(page, '9 декабря').click();
  await expect(month(page).locator('.month__task')).toHaveCount(2);
  await expect(page.locator('.task__title')).toHaveText(['Отчёт']);
});

test('все задачи дня видны в клетке, ничего не прячется', async ({ page }) => {
  for (const title of ['Раз', 'Два', 'Три', 'Четыре', 'Пять']) {
    await page.getByLabel('Срок новой задачи').fill('2026-12-03');
    await add(page, title);
  }
  await page.getByRole('button', { name: 'Календарь', exact: true }).click();
  await expect(day(page, '3 декабря').locator('.month__task')).toHaveText(['Раз', 'Два', 'Три', 'Четыре', 'Пять']);
  await expect(day(page, '3 декабря').locator('.month__task').last()).toBeInViewport();
});
