import { expect, test } from '@playwright/test';

/**
 * Smoke test skeleton (spec §11). Replace with the five real flows as features land.
 */
test('home page renders in French', async ({ page }) => {
  await page.goto('/fr');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
