import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { apiUrl, authenticatePage, createApiSession, uploadTrack } from './helpers/api';

function padded(index: number) {
	return String(index).padStart(2, '0');
}

async function waitForQueryResponse(page: Page, pathname: string, q: string) {
	const responsePromise = page.waitForResponse((response) => {
		const url = new URL(response.url());
		return response.ok() && url.pathname === pathname && url.searchParams.get('q') === q;
	});
	return responsePromise;
}

async function fillAndWait(page: Page, label: string, q: string, pathname: string) {
	const responsePromise = waitForQueryResponse(page, pathname, q);
	await page.getByLabel(label).fill(q);
	await responsePromise;
}

async function uploadAlphabetTracks(page: Page, stamp: number) {
	const first = await uploadTrack(page.request, {
		title: `Alpha Nav ${stamp}`,
		artist: `Alpha Nav Artist ${stamp}`,
		seconds: 0.1
	});
	const fillerInputs = Array.from({ length: 22 }, (_, index) => ({
		title: `Maze Nav ${stamp} ${padded(index + 1)}`,
		artist: `Maze Nav Artist ${stamp} ${padded(index + 1)}`,
		seconds: 0.1
	}));
	for (let offset = 0; offset < fillerInputs.length; offset += 8) {
		await Promise.all(fillerInputs.slice(offset, offset + 8).map((input) => uploadTrack(page.request, input)));
	}
	const last = await uploadTrack(page.request, {
		title: `Zulu Nav ${stamp}`,
		artist: `Zulu Nav Artist ${stamp}`,
		seconds: 0.1
	});
	return { first, last };
}

async function createAlphabetPlaylists(api: APIRequestContext, stamp: number) {
	const names = [
		`Alpha Playlist Nav ${stamp}`,
		...Array.from({ length: 22 }, (_, index) => `Maze Playlist Nav ${stamp} ${padded(index + 1)}`),
		`Zulu Playlist Nav ${stamp}`
	];
	for (let offset = 0; offset < names.length; offset += 8) {
		await Promise.all(names.slice(offset, offset + 8).map(async (name) => {
			const response = await api.post(apiUrl('/api/playlists'), { data: { name } });
			expect(response.status(), await response.text()).toBe(201);
		}));
	}
}

async function elementTop(page: Page, text: string) {
	const box = await page.locator('li, .MuiCard-root').filter({ hasText: text }).first().boundingBox();
	return box?.y ?? null;
}

test('alphabet index accelerates long library, artist, and playlist lists', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await authenticatePage(page, 'admin');
	const reset = await page.request.patch(apiUrl('/api/me/preferences'), {
		data: { language: 'en', theme: 'system', autoPlayNext: true, defaultLibrarySort: 'createdAt:desc' }
	});
	expect(reset.status(), await reset.text()).toBe(200);
	const stamp = Date.now();
	const tracks = await uploadAlphabetTracks(page, stamp);
	const api = await createApiSession('admin');
	await createAlphabetPlaylists(api, stamp);
	await api.dispose();

	await page.goto('/library');
	await fillAndWait(page, 'Search tracks', `Nav ${stamp}`, '/api/tracks');
	await expect(page.getByText('24 tracks', { exact: true })).toBeVisible({ timeout: 20_000 });
	const libraryIndex = page.getByRole('navigation', { name: 'Jump to letter' });
	await expect(libraryIndex).toBeVisible();
	const initialAlphaTop = await elementTop(page, tracks.first.title);
	expect(initialAlphaTop === null || initialAlphaTop > 700).toBe(true);
	await libraryIndex.getByRole('button', { name: 'A', exact: true }).click();
	await expect.poll(() => elementTop(page, tracks.first.title), { timeout: 10_000 }).toBeLessThan(300);

	await page.goto('/artists');
	await fillAndWait(page, 'Search artists', `Nav Artist ${stamp}`, '/api/artists');
	const artistIndex = page.getByRole('navigation', { name: 'Jump to letter' });
	await expect(artistIndex).toBeVisible();
	const artistScrollBefore = await page.evaluate(() => window.scrollY);
	await artistIndex.getByRole('button', { name: 'Z', exact: true }).click();
	await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 10_000 }).toBeGreaterThan(artistScrollBefore);
	await expect.poll(() => elementTop(page, `Zulu Nav Artist ${stamp}`), { timeout: 10_000 }).toBeLessThan(650);

	await page.goto('/playlists');
	await fillAndWait(page, 'Search playlists', `Playlist Nav ${stamp}`, '/api/playlists');
	const playlistIndex = page.getByRole('navigation', { name: 'Jump to letter' });
	await expect(playlistIndex).toBeVisible();
	const playlistScrollBefore = await page.evaluate(() => window.scrollY);
	await playlistIndex.getByRole('button', { name: 'Z', exact: true }).click();
	await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 10_000 }).toBeGreaterThan(playlistScrollBefore);
	await expect.poll(() => elementTop(page, `Zulu Playlist Nav ${stamp}`), { timeout: 10_000 }).toBeLessThan(650);
});

test('playback uses an ambient accent while administration remains neutral', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'dark' });
	await authenticatePage(page, 'admin');
	const stamp = Date.now();
	const lyrics = '[00:00.00]First ambient line\n[00:04.00]Second ambient line';
	const track = await uploadTrack(page.request, {
		title: `Ambient Design ${stamp}`,
		artist: 'Ambient Design Artist',
		seconds: 60,
		lyricsLrc: lyrics
	});

	await page.goto('/');
	const main = page.locator('main');
	await expect(main).toHaveAttribute('data-surface', 'ambient');
	const ambientBackground = await main.evaluate((element) => getComputedStyle(element).backgroundImage);
	expect(ambientBackground).toContain('radial-gradient');

	await page.goto('/admin');
	await expect(main).toHaveAttribute('data-surface', 'admin');
	const adminBackground = await main.evaluate((element) => getComputedStyle(element).backgroundImage);
	expect(adminBackground).toBe('none');
	await expect(page.getByText('Owner').first()).toBeVisible();

	await page.goto(`/library/${track.id}`);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect(page.getByRole('region', { name: 'Player' })).toBeVisible();
	await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--rl-accent').trim())).not.toBe('');
	const accent = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--rl-accent').trim());
	expect(accent).toMatch(/^(#|hsl\()/);

	await page.getByRole('button', { name: 'Open player', exact: true }).first().click();
	const playerDialog = page.getByRole('dialog');
	await playerDialog.getByRole('tab', { name: 'Lyrics' }).click();
	const activeLine = playerDialog.getByRole('button', { name: /First ambient line/ });
	const inactiveLine = playerDialog.getByRole('button', { name: /Second ambient line/ });
	await expect(activeLine).toBeVisible();
	const activeStyle = await activeLine.evaluate((element) => ({
		fontWeight: getComputedStyle(element).fontWeight,
		transform: getComputedStyle(element).transform
	}));
	const inactiveFilter = await inactiveLine.evaluate((element) => getComputedStyle(element).filter);
	expect(Number(activeStyle.fontWeight)).toBeGreaterThanOrEqual(700);
	expect(activeStyle.transform).not.toBe('none');
	expect(inactiveFilter).toContain('blur');
});

test('viewer accounts see playback actions without library mutation controls', async ({ page }) => {
	const api = await createApiSession('admin');
	const stamp = Date.now();
	const track = await uploadTrack(api, {
		title: `Viewer Hidden ${stamp}`,
		artist: 'Viewer Hidden Artist',
		seconds: 2
	});
	const playlistResponse = await api.post(apiUrl('/api/playlists'), {
		data: { name: `Viewer Playlist ${stamp}` }
	});
	expect(playlistResponse.status(), await playlistResponse.text()).toBe(201);
	const playlist = await playlistResponse.json();
	const addResponse = await api.post(apiUrl(`/api/playlists/${playlist.id}/tracks`), {
		data: { trackId: track.id }
	});
	expect(addResponse.status(), await addResponse.text()).toBe(201);
	await api.dispose();

	await authenticatePage(page, 'viewer');
	await page.goto(`/library/${track.id}`);
	await expect(page.getByRole('heading', { name: track.title })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Add to queue' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Lyrics' })).toBeHidden();
	await expect(page.getByRole('button', { name: 'Edit' })).toBeHidden();
	await expect(page.getByRole('button', { name: 'Delete' })).toBeHidden();

	await page.goto('/library');
	await fillAndWait(page, 'Search tracks', track.title, '/api/tracks');
	await page.locator('li').filter({ hasText: track.title }).first().getByLabel('Track actions').click();
	await expect(page.getByRole('menuitem', { name: 'Add to playlist' })).toBeHidden();
	await page.keyboard.press('Escape');

	await page.goto('/playlists');
	await expect(page.getByRole('button', { name: 'Create playlist' })).toHaveCount(0);
	await page.goto(`/playlists/${playlist.id}`);
	await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Add music' })).toBeHidden();
	await expect(page.getByRole('button', { name: 'Edit' })).toBeHidden();
	await expect(page.getByRole('button', { name: 'Delete playlist' })).toBeHidden();
	await expect(page.getByLabel('Remove from playlist')).toBeHidden();
});
