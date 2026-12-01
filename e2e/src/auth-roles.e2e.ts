import { expect, test, type Page } from '@playwright/test';
import { signInThroughWorkspace } from './helpers/api';

async function persistedLibraryQueryCount(page: Page) {
	return page.evaluate(async () => {
		const databases = await indexedDB.databases();
		if (!databases.some((database) => database.name === 'keyval-store')) return 0;
		const database = await new Promise<IDBDatabase>((resolve, reject) => {
			const request = indexedDB.open('keyval-store');
			request.onerror = () => reject(request.error);
			request.onsuccess = () => resolve(request.result);
		});
		if (!database.objectStoreNames.contains('keyval')) {
			database.close();
			return 0;
		}
		const value = await new Promise<unknown>((resolve, reject) => {
			const request = database.transaction('keyval', 'readonly').objectStore('keyval').get('r-listener-library-cache');
			request.onerror = () => reject(request.error);
			request.onsuccess = () => resolve(request.result);
		});
		database.close();
		if (typeof value !== 'string') return 0;
		const persisted = JSON.parse(value) as { clientState?: { queries?: unknown[] } };
		return persisted.clientState?.queries?.length ?? 0;
	});
}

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
	await page.goto('/library');
	await expect.poll(() => persistedLibraryQueryCount(page)).toBeGreaterThan(0);
	await expect.poll(() => page.evaluate(() => window.localStorage.getItem('r-listener-session-snapshot'))).not.toBeNull();
	await page.getByRole('button', { name: 'Account' }).click();
	await page.getByRole('menuitem', { name: 'Sign out' }).click();
	await expect(page).toHaveURL(/\/signin$/);
	await expect(page.getByRole('heading', { name: 'R Listener' })).toBeVisible();
	await expect.poll(() => persistedLibraryQueryCount(page)).toBe(0);
	await expect.poll(() => page.evaluate(() => window.localStorage.getItem('r-listener-session-snapshot'))).toBeNull();
});
