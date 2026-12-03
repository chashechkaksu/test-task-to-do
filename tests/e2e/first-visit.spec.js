import { expect, test } from '@playwright/test';

test('при первом заходе четыре примера, после удаления они не возвращаются', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.task')).toHaveCount(4);
  await expect(page.getByRole('status')).toHaveText('Сделано 1 из 4');

  for (let i = 0; i < 4; i += 1) {
    await page.locator('.task__more').first().click();
    await page.locator('.task__delete').first().click();
  }
  await page.reload();
  await expect(page.locator('.task')).toHaveCount(0);
  await expect(page.getByText('Задач пока нет')).toBeVisible();
});
