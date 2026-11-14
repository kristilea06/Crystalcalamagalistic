import { test, expect } from '@playwright/test';

test('simulation controls respond and personal metrics persist', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/Being Suit — Systems Simulation/i);
  await expect(page.getByRole('heading', { name: /Suit systems simulator/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /run simulation/i })).toBeVisible();
  await expect(page.getByText('SIMULATED')).toBeVisible();
  await page.locator('#loadRange').evaluate((element: HTMLInputElement) => {
    element.value = '80';
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(page.locator('#systemLoad')).toHaveText('80%');
  await page.getByRole('button', { name: /run simulation/i }).click();
  await expect(page.getByRole('button', { name: /pause simulation/i })).toBeVisible();
  await page.waitForTimeout(1100);
  await expect(page.locator('#elapsed')).not.toHaveText('00:00');
  await page.getByRole('button', { name: /pause simulation/i }).click();
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page.locator('#elapsed')).toHaveText('00:00');

  await page.getByRole('button', { name: /add a glass/i }).click();
  await page.getByLabel(/how are you feeling/i).selectOption('4');
  await page.getByRole('button', { name: /save mood/i }).click();
  await page.getByRole('button', { name: /start focus/i }).click();
  await page.waitForTimeout(1100);
  await page.reload();

  await expect(page.getByRole('button', { name: /run simulation/i })).toBeVisible();
  await expect(page.getByText('1', { exact: true })).toBeVisible();
  await expect(page.getByText('Today: Good')).toBeVisible();
  await expect(page.getByRole('button', { name: /pause focus/i })).toBeVisible();
  await page.getByRole('button', { name: /pause focus/i }).click();
  await expect(page.locator('#focusTotal')).not.toHaveText('0 sec');
});
