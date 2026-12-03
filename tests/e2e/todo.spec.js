import { expect, test } from '@playwright/test';

const errors = [];

test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto('/');
});

test.afterEach(() => expect(errors).toEqual([]));

const add = async (page, title) => {
  await page.getByLabel('Новая задача').fill(title);
  await page.getByLabel('Новая задача').press('Enter');
};
const cards = (page) => page.locator('.task');

test('добавляет, отмечает, удаляет и помнит список после перезагрузки', async ({ page }) => {
  await expect(page.getByText('Задач пока нет')).toBeVisible();
  await add(page, 'Купить хлеб');
  await add(page, 'Полить цветы');
  await expect(cards(page)).toHaveCount(2);
  await expect(page.getByLabel('Новая задача')).toHaveValue('');

  await page.getByRole('checkbox', { name: 'Купить хлеб' }).check();
  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Купить хлеб' })).toBeChecked();
  await expect(page.getByRole('status')).toHaveText('Сделано 1 из 2');

  await page.getByRole('button', { name: 'Удалить задачу «Купить хлеб»' }).click();
  await page.reload();
  await expect(cards(page)).toHaveCount(1);
  await expect(page.getByRole('checkbox', { name: 'Полить цветы' })).not.toBeChecked();
});

test('не добавляет пустую задачу и выводит HTML как текст', async ({ page }) => {
  await add(page, '    ');
  await expect(cards(page)).toHaveCount(0);

  const title = '<img src=x onerror=alert(1)>';
  await add(page, title);
  await expect(page.locator('.task__title')).toHaveText(title);
  await expect(page.locator('.task img')).toHaveCount(0);
});

test('расцветает, когда всё сделано', async ({ page }) => {
  await add(page, 'Одна');
  await page.getByRole('checkbox', { name: 'Одна' }).check();
  await expect(page.getByRole('status')).toHaveText('Расцвело! Всё сделано');
});

test('не падает на испорченных данных', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('todo.tasks', 'сломано{'));
  await page.reload();
  await add(page, 'Новая');
  await expect(cards(page)).toHaveCount(1);
});

test('длинное слово не ломает вёрстку на телефоне', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await add(page, 'я'.repeat(200));
  const overflow = await page.evaluate(() => {
    const card = document.querySelector('.task');
    return card.scrollWidth - card.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(1);
});

test('приоритет меняет цвет карточки и сохраняется', async ({ page }) => {
  await page.getByLabel('Приоритет новой задачи').selectOption('high');
  await add(page, 'Срочное');
  await expect(cards(page)).toHaveClass(/task--high/);
  await expect(page.getByLabel('Приоритет новой задачи')).toHaveValue('none');

  await page.getByLabel('Приоритет задачи «Срочное»').selectOption('low');
  await page.reload();
  await expect(cards(page)).toHaveClass(/task--low/);
  await expect(cards(page)).not.toHaveClass(/task--high/);
});

test('редактирование: Enter сохраняет, Esc отменяет, пустое не стирает', async ({ page }) => {
  await add(page, 'Старое');
  const field = page.getByLabel('Новое название задачи');

  await page.locator('.task__title').dblclick();
  await field.fill('Новое');
  await field.press('Enter');
  await expect(page.locator('.task__title')).toHaveText('Новое');
  await expect(page.getByRole('checkbox', { name: 'Новое' })).not.toBeChecked();

  await page.getByRole('button', { name: 'Изменить задачу «Новое»' }).click();
  await field.fill('Лишнее');
  await field.press('Escape');
  await expect(page.locator('.task__title')).toHaveText('Новое');

  await page.getByRole('button', { name: 'Изменить задачу «Новое»' }).click();
  await field.fill('   ');
  await field.press('Enter');
  await page.reload();
  await expect(page.locator('.task__title')).toHaveText('Новое');
});

test('фильтры и счётчик', async ({ page }) => {
  await add(page, 'Первая');
  await add(page, 'Вторая');
  await page.getByRole('checkbox', { name: 'Первая' }).check();
  await expect(page.getByText('Осталось: 1')).toBeVisible();

  await page.getByRole('button', { name: 'Активные' }).click();
  await expect(page.locator('.task__title')).toHaveText(['Вторая']);
  await page.getByRole('checkbox', { name: 'Вторая' }).click();
  await expect(page.getByText('Активных задач нет')).toBeVisible();

  await page.getByRole('button', { name: 'Выполненные' }).click();
  await expect(cards(page)).toHaveCount(2);
  await add(page, 'Третья'); // новая задача должна быть видна
  await expect(cards(page)).toHaveCount(3);
});

test('удаление можно отменить, порядок сохраняется', async ({ page }) => {
  for (const title of ['Раз', 'Два', 'Три']) await add(page, title);
  await page.getByRole('button', { name: 'Удалить задачу «Два»' }).click();
  await expect(cards(page)).toHaveCount(2);
  await page.getByRole('button', { name: 'Отменить' }).click();
  await page.reload();
  await expect(page.locator('.task__title')).toHaveText(['Раз', 'Два', 'Три']);
});
