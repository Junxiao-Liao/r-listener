import { expect, test } from '@playwright/test';
import { createWav, authenticatePage, uploadTrack } from './helpers/api';

test('browser upload creates a playable library track', async ({ page }) => {
	await authenticatePage(page);
	const title = `Browser Upload ${Date.now()}`;
	await page.goto('/upload');
	await page.locator('input[type="file"]').setInputFiles({
		name: 'browser-upload.wav',
		mimeType: 'audio/wav',
		buffer: createWav(2)
	});
	const row = page.locator('.MuiCard-root').filter({ hasText: 'browser-upload.wav' }).first();
	await expect(page.getByText('browser-upload.wav')).toBeVisible();
	await row.getByLabel('Title').fill(title);
	await page.getByRole('button', { name: /Upload 1 tracks/ }).click();
	await expect(page.getByText('done').first()).toBeVisible({ timeout: 20000 });
	await page.goto('/library');
	await page.getByLabel('Search tracks').fill(title);
	await expect(page.getByRole('link', { name: title })).toBeVisible();
});

test('track metadata and lyrics can be corrected before deletion', async ({ page }) => {
	await authenticatePage(page);
	const original = `Detail Original ${Date.now()}`;
	const renamed = `Detail Renamed ${Date.now()}`;
	const track = await uploadTrack(page.request, {
		title: original,
		artist: 'Original Artist',
		album: 'Original Album',
		lyricsLrc: '[00:01.00]first line\n[00:02.00]second line'
	});
	await page.goto('/library');
	await page.getByLabel('Search tracks').fill(original);
	await page.getByRole('link', { name: original }).click();
	await expect(page.getByRole('heading', { name: original })).toBeVisible();
	await page.getByRole('button', { name: 'Edit' }).click();
	const editDialog = page.getByRole('dialog');
	await editDialog.getByLabel('Title').fill(renamed);
	await editDialog.getByLabel('Artists, comma separated').fill('Corrected Artist, Second Artist');
	await editDialog.getByLabel('Album').fill('Corrected Album');
	await editDialog.getByLabel('Track number').fill('7');
	await editDialog.getByLabel('Year').fill('2024');
	await editDialog.getByLabel('Genre').fill('Jazz');
	await editDialog.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('heading', { name: renamed })).toBeVisible();
	await expect(page.getByText('Corrected Artist, Second Artist')).toBeVisible();
	await expect(page.getByText(/Corrected Album · 2024 · Jazz/)).toBeVisible();
	await page.getByRole('button', { name: 'Lyrics' }).click();
	const lyricsDialog = page.getByRole('dialog');
	await expect(lyricsDialog.getByPlaceholder('Paste LRC or plain lyrics')).toHaveValue(/first line/);
	await lyricsDialog.getByRole('button', { name: 'Cancel' }).click();
	await expect(page.getByText('Synced lyrics')).toBeVisible();
	await page.getByRole('button', { name: 'Delete' }).first().click();
	const deleteDialog = page.getByRole('dialog');
	await deleteDialog.getByRole('button', { name: 'Delete' }).click();
	await expect(page).toHaveURL(/\/library$/);
	await page.getByLabel('Search tracks').fill(renamed);
	await expect(page.getByText('No tracks match this view.')).toBeVisible();
	expect(track.id).toBeTruthy();
});
