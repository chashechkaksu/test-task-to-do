import { expect, test } from '@playwright/test';

const errors = [];

test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('https://date.nager.at/**', (route) => route.fulfill({ json: [] }));
  await page.addInitScript(() => {
    if (localStorage.getItem('todo.tasks') === null) localStorage.setItem('todo.tasks', '[]');
  });
  await page.goto('/');
});

test.afterEach(() => expect(errors).toEqual([]));

const menu = (page) => page.getByRole('dialog', { name: 'Горячие клавиши' });
const search = (page) => page.getByRole('combobox', { name: 'Найти действие' });

test('открывается кнопкой с подписью и по Ctrl+K, закрывается по Esc', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Горячие клавиши' });
  await button.click();
  await expect(menu(page)).toBeVisible();
  await expect(search(page)).toBeFocused();
  await expect(menu(page).getByRole('option', { name: /Новая задача/ }).locator('kbd')).toHaveText('N');
  await page.keyboard.press('Escape');
  await expect(menu(page)).toBeHidden();
  await expect(button).toBeFocused();

  await page.getByLabel('Новая задача').focus();
  await page.keyboard.press('Control+KeyK');
  await expect(menu(page)).toBeVisible();
});

test('действие выбирается поиском и стрелками', async ({ page }) => {
  await page.keyboard.press('Control+KeyK');
  await search(page).fill('календ');
  await page.keyboard.press('Enter');
  await expect(page.locator('.month')).toBeVisible();

  await page.keyboard.press('Control+KeyK');
  await expect(search(page)).toHaveValue('');
  await page.keyboard.press('ArrowDown');
  await expect(menu(page).getByRole('option').nth(1)).toHaveAttribute('aria-selected', 'true');
  await menu(page).getByRole('option', { name: /Показать задачи/ }).click();
  await expect(page.locator('.month')).toBeHidden();
});

test('из окна можно сразу добавить задачу', async ({ page }) => {
  await page.keyboard.press('Control+KeyK');
  await search(page).fill('Купить <b>молоко</b>');
  await page.keyboard.press('Enter');
  await expect(page.locator('.task__title')).toHaveText(['Купить <b>молоко</b>']);
  await expect(menu(page)).toBeHidden();
});

test('одиночные клавиши и русская раскладка, при наборе текста молчат', async ({ page }) => {
  const field = page.getByLabel('Новая задача');
  await page.keyboard.press('KeyN');
  await expect(field).toBeFocused();
  await page.keyboard.type('n/12?');
  await expect(field).toHaveValue('n/12?');
  await expect(menu(page)).toBeHidden();

  await field.blur();
  await page.keyboard.press('Slash');
  await expect(page.getByLabel('Поиск по задачам')).toBeFocused();
  await page.getByLabel('Поиск по задачам').blur();
  await page.keyboard.press('Digit2');
  await expect(page.locator('.month')).toBeVisible();
  await page.evaluate(() => document.activeElement.blur());
  await page.evaluate(() => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'л', code: 'KeyK', ctrlKey: true, bubbles: true })));
  await expect(menu(page)).toBeVisible();
});
