import { expect, test } from '@playwright/test';

test('на телефоне первая задача видна без прокрутки, фильтры в одну строку', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await page.goto('/');
  const title = await page.locator('.task__title').first().boundingBox();
  expect(title.y + title.height).toBeLessThan(760);
  const tops = await page.locator('.filters__button').evaluateAll((list) => new Set(list.map((b) => b.offsetTop)).size);
  expect(tops).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('настройки карточки спрятаны в меню, Esc его закрывает', async ({ page }) => {
  await page.goto('/');
  const card = page.locator('.task').first();
  const toggle = card.locator('.task__more');
  await expect(card.locator('.task__delete')).toBeHidden();

  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(card.locator('.task__delete')).toBeVisible();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  await expect(card.locator('.task__delete')).toBeHidden();
  await expect(toggle).toBeFocused();
});

test('переключатель вида под растением, палитра в уголке панели', async ({ page }) => {
  await page.goto('/');
  const views = await page.locator('.side .views').boundingBox();
  const plant = await page.locator('.plant').boundingBox();
  expect(views.y).toBeGreaterThanOrEqual(plant.y + plant.height);
  const side = await page.locator('.side').boundingBox();
  const colors = await page.getByRole('button', { name: 'Цвета', exact: true }).boundingBox();
  expect(colors.y - side.y).toBeLessThan(24);
  expect(side.x + side.width - colors.x - colors.width).toBeLessThan(24);
});

test('открытое меню лежит поверх и не растягивает карточку', async ({ page }) => {
  await page.goto('/');
  const card = page.locator('.task').first();
  const height = () => card.evaluate((el) => el.offsetHeight);
  const before = await height();
  await card.locator('.task__more').click();
  await expect(card.locator('.task__delete')).toBeVisible();
  expect(await height()).toBe(before);
  await card.locator('.task__delete').click(); // кнопку не перекрывают соседи
  await expect(page.locator('.task')).toHaveCount(3);
});
