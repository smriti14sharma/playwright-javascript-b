import { test, expect } from '@playwright/test';

test('Verify Conduit homepage loads successfully', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByText('Global Feed')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sign In' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sign Up' })).toBeVisible();
});