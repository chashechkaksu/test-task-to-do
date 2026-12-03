// Каверзные сценарии на стыке функций
import { expect, test } from '@playwright/test';

const errors = [];

test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('https://date.nager.at/**', (route) => route.fulfill({ json: [] }));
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
const menu = (page, title) => page.getByLabel(`Действия с задачей «${title}»`).click();
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('todo.tasks')));

for (const label of ['Начало', 'Срок']) {
  test(`дату «${label}» можно набрать на клавиатуре`, async ({ page }) => {
    await add(page, 'Отчёт 20.12');
    await menu(page, 'Отчёт');
    const field = page.getByLabel(`${label} задачи «Отчёт»`);
    await field.focus();
    await page.keyboard.type('12'); // месяц, затем день и год (формат тестового браузера)
    await page.keyboard.type('10');
    await page.keyboard.type('2026');
    await expect(field).toHaveValue('2026-12-10');
    expect((await stored(page))[0][label === 'Начало' ? 'start' : 'due']).toBe('2026-12-10');
  });
}

test('срок раньше начала подтягивает и начало', async ({ page }) => {
  await add(page, 'Отчёт 20.12');
  await menu(page, 'Отчёт');
  await page.getByLabel('Срок задачи «Отчёт»').fill('2026-12-01');
  await expect(page.getByLabel('Начало задачи «Отчёт»')).toHaveValue('2026-12-01');
});

test('две вкладки не затирают задачи друг друга', async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto('/');
  await add(page, 'Из первой');
  await expect(other.locator('.task__title')).toHaveText(['Из первой']);
  await add(other, 'Из второй');
  await expect(page.locator('.task__title')).toHaveText(['Из первой', 'Из второй']);
});

test('отмена повтора не стирает правки, сделанные после отметки', async ({ page }) => {
  await add(page, 'Полить сегодня');
  await menu(page, 'Полить');
  await page.getByLabel('Повтор задачи «Полить»').selectOption('day');
  await page.keyboard.press('Escape');
  await page.locator('.task__check').first().check();
  await page.locator('.task__title').first().dblclick();
  await page.getByLabel('Новое название задачи').fill('Полить цветы');
  await page.getByLabel('Новое название задачи').press('Enter');
  await page.getByRole('button', { name: 'Отменить' }).click();
  await expect(page.locator('.task__title')).toHaveText(['Полить цветы']);
  await expect(page.locator('.task__check')).not.toBeChecked();
});

test('незаписанное название не пропадает, когда открывают окно клавиш', async ({ page }) => {
  await add(page, 'Старое');
  await page.locator('.task__title').dblclick();
  await page.getByLabel('Новое название задачи').fill('Новое');
  await page.keyboard.press('Control+KeyK');
  await page.keyboard.press('Escape');
  await expect(page.locator('.task__title')).toHaveText(['Новое']);
});

test('переполненное хранилище: предупреждение, а не поломка', async ({ page }) => {
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
  await add(page, 'Не влезла');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.locator('.task__title')).toHaveText(['Не влезла']);
});

test('триста задач: отметка отрабатывает быстро', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('todo.tasks', JSON.stringify(
    Array.from({ length: 300 }, (_, i) => ({ id: `t${i}`, title: `Задача ${i}`, start: '2026-12-01', due: '2026-12-25', order: i })),
  )));
  await page.reload();
  const started = Date.now();
  await page.locator('.task__check').first().check();
  await page.locator('[data-view="month"]').click();
  await expect(page.locator('.month')).toBeVisible();
  expect(Date.now() - started).toBeLessThan(4000);
});
