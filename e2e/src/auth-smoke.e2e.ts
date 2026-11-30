import { expect, test } from '@playwright/test';

test('admin can sign in and reach the discovery surface', async ({ page }) => {
	await page.goto('/signin');
	await page.getByLabel('Username').fill('admin');
	await page.getByLabel('Password').fill('SeedAdmin123!');
	await page.getByRole('button', { name: 'Sign in' }).click();
	await expect(page).toHaveURL(/\/$/);
	await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible();
	await expect(page.getByText('Default')).toBeVisible();
});
