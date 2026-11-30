import { expect, test } from '@playwright/test';
import { signInThroughWorkspace } from './helpers/api';

test('invalid credentials are rejected and demo listening is viewer-only', async ({ page }) => {
	await page.goto('/signin');
	await page.getByLabel('Username').fill('admin');
	await page.getByLabel('Password').fill('wrong-password');
	await page.getByRole('button', { name: 'Sign in' }).click();
	await expect(page.getByText('Wrong username or password.')).toBeVisible();

	await page.getByRole('button', { name: 'Try Demo' }).click();
	await expect(page).toHaveURL(/\/$/);
	await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Upload', exact: true })).toBeHidden();
	await page.goto('/upload');
	await expect(page.getByText('Viewers cannot upload tracks.')).toBeVisible();
});

test('members can sign out and are returned to sign-in', async ({ page }) => {
	await signInThroughWorkspace(page, 'member');
	await page.getByRole('button', { name: 'Account' }).click();
	await page.getByRole('menuitem', { name: 'Sign out' }).click();
	await expect(page).toHaveURL(/\/signin$/);
	await expect(page.getByRole('heading', { name: 'R Listener' })).toBeVisible();
});
