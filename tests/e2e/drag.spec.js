import { expect, test } from '@playwright/test';

const errors = [];

test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    if (localStorage.getItem('todo.tasks') === null) localStorage.setItem('todo.tasks', '[]');
  });
  await page.goto('/');
  for (const title of ['Раз', 'Два', 'Три']) {
    await page.getByLabel('Новая задача').fill(title);
    await page.getByLabel('Новая задача').press('Enter');
  }
});

test.afterEach(() => expect(errors).toEqual([]));

const titles = (page) => page.locator('.task__title');
const handle = (page, title) => page.getByRole('button', { name: `Переместить задачу «${title}»` });

async function drag(page, from, to) {
  const start = await handle(page, from).boundingBox();
  const end = await page.locator('.task').filter({ hasText: to }).boundingBox();
  await page.mouse.move(start.x + 20, start.y + 20);
  await page.mouse.down();
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 8 });
}

test('карточка перетаскивается мышью, порядок сохраняется', async ({ page }) => {
  await drag(page, 'Раз', 'Три');
  await expect(page.locator('.task--target')).toContainText('Три');
  await page.mouse.up();
  await expect(titles(page)).toHaveText(['Два', 'Три', 'Раз']);
  await expect(page.locator('.task--dragging, .task--target')).toHaveCount(0);
  await page.reload();
  await expect(titles(page)).toHaveText(['Два', 'Три', 'Раз']);
});

test('Esc отменяет перетаскивание', async ({ page }) => {
  await drag(page, 'Раз', 'Три');
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(titles(page)).toHaveText(['Раз', 'Два', 'Три']);
  await expect(page.locator('.task--dragging, .task--target')).toHaveCount(0);
});

test('стрелками с клавиатуры, фокус остаётся на ручке', async ({ page }) => {
  await handle(page, 'Раз').focus();
  await page.keyboard.press('ArrowRight');
  await expect(titles(page)).toHaveText(['Два', 'Раз', 'Три']);
  await expect(handle(page, 'Раз')).toBeFocused();
  await expect(page.locator('.board__announce')).toHaveText('Задача «Раз» на месте 2 из 3');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown'); // дальше некуда
  await expect(titles(page)).toHaveText(['Два', 'Три', 'Раз']);
  await page.keyboard.press('ArrowUp');
  await expect(titles(page)).toHaveText(['Два', 'Раз', 'Три']);
});
