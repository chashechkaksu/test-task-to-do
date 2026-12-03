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
