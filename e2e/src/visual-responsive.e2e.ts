import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { apiUrl, authenticatePage, uploadTracks } from './helpers/api';

const mobileViewport = { width: 390, height: 844 };

async function expectNoHorizontalOverflow(page: Page) {
	const metrics = await page.evaluate(() => ({
		innerWidth: window.innerWidth,
		documentScrollWidth: document.documentElement.scrollWidth,
		bodyScrollWidth: document.body.scrollWidth
	}));
	expect(Math.max(metrics.documentScrollWidth, metrics.bodyScrollWidth)).toBeLessThanOrEqual(metrics.innerWidth + 1);
}

async function gotoAndExpectHeading(page: Page, route: string, heading: string) {
	let lastError: unknown;
	for (let attempt = 0; attempt < 2; attempt += 1) {
		await page.goto(route);
		try {
			await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible({ timeout: attempt === 0 ? 5_000 : 10_000 });
			return;
		} catch (error) {
			lastError = error;
		}
	}
	throw lastError;
}

function cssColorChannels(value: string) {
	const srgb = value.match(/^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)$/);
	if (srgb) return [Number(srgb[1]), Number(srgb[2]), Number(srgb[3])];
	const rgb = value.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*[\d.]+)?\)$/);
	return rgb ? [Number(rgb[1]) / 255, Number(rgb[2]) / 255, Number(rgb[3]) / 255] : [1, 1, 1];
}

function linearColorChannel(value: number) {
	return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(channels: number[]) {
	const [red = 0, green = 0, blue = 0] = channels.map(linearColorChannel);
	return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastRatio(first: number[], second: number[]) {
	const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
	return ((values[0] ?? 0) + 0.05) / ((values[1] ?? 0) + 0.05);
}

function gradientColors(background: string) {
	return Array.from(background.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*[\d.]+)?\)/g), (match) => [
		Number(match[1]) / 255,
		Number(match[2]) / 255,
		Number(match[3]) / 255
	]);
}

async function expectDarkSurface(page: Page, selector: string) {
	const colors = await page.locator(selector).first().evaluate((element) => ({
		backgroundColor: getComputedStyle(element).backgroundColor,
		color: getComputedStyle(element).color
	}));
	const background = cssColorChannels(colors.backgroundColor);
	const foreground = cssColorChannels(colors.color);
	expect(Math.max(...background), `${selector}: ${colors.backgroundColor}`).toBeLessThan(0.45);
	expect(contrastRatio(foreground, background), `${selector}: ${JSON.stringify(colors)}`).toBeGreaterThanOrEqual(4.5);
}

async function fillSearchAndWait(page: Page, label: string, q: string, pathname: string) {
	const responsePromise = page.waitForResponse((response) => {
		const url = new URL(response.url());
		return response.ok() && url.pathname === pathname && url.searchParams.get('q') === q;
	});
	await page.getByLabel(label).fill(q);
	await responsePromise;
}

async function captureAuditScreenshot(page: Page, name: string, fullPage = true) {
	const directory = process.env.VISUAL_AUDIT_DIR;
	if (!directory) return;
	mkdirSync(directory, { recursive: true });
	await page.screenshot({ path: path.join(directory, `${name}.png`), fullPage });
}

test('fallback artwork gives uncredited tracks and artists distinct visual identities', async ({ page }) => {
	await authenticatePage(page, 'member');
	const stamp = Date.now();
	const alphaTitle = `Visual Alpha ${stamp}`;
	const betaTitle = `Visual Beta ${stamp}`;
	const alphaArtist = `Alpha Visual ${stamp}`;
	const betaArtist = `Beta Visual ${stamp}`;
	await uploadTracks(page.request, [
		{ title: alphaTitle, artist: alphaArtist, seconds: 6 },
		{ title: betaTitle, artist: betaArtist, seconds: 6 }
	]);

	await page.goto('/library');
	await fillSearchAndWait(page, 'Search tracks', `Visual ${stamp}`, '/api/tracks');
	const alphaTrackArt = page.locator('li').filter({ hasText: alphaTitle }).getByRole('img', { name: alphaTitle }).first();
	const betaTrackArt = page.locator('li').filter({ hasText: betaTitle }).getByRole('img', { name: betaTitle }).first();
	await expect(alphaTrackArt).toBeVisible();
	await expect(betaTrackArt).toBeVisible();
	const trackBackgrounds = await Promise.all([alphaTrackArt, betaTrackArt].map((artwork) => artwork.evaluate((element) => getComputedStyle(element).backgroundImage)));
	expect(trackBackgrounds[0]).not.toBe('none');
	expect(trackBackgrounds[1]).not.toBe('none');
	expect(trackBackgrounds[0]).not.toBe(trackBackgrounds[1]);
	for (const background of trackBackgrounds) {
		for (const color of gradientColors(background)) {
			expect(contrastRatio([1, 1, 1], color), background).toBeGreaterThanOrEqual(3);
		}
	}

	await page.goto('/artists');
	await fillSearchAndWait(page, 'Search artists', `Visual ${stamp}`, '/api/artists');
	const alphaArtistLink = page.getByRole('link', { name: alphaArtist });
	const betaArtistLink = page.getByRole('link', { name: betaArtist });
	const alphaArtistArt = alphaArtistLink.getByRole('img', { name: alphaArtist });
	const betaArtistArt = betaArtistLink.getByRole('img', { name: betaArtist });
	await expect(alphaArtistArt).toBeVisible();
	await expect(betaArtistArt).toBeVisible();
	const artistBackgrounds = await Promise.all([alphaArtistArt, betaArtistArt].map((artwork) => artwork.evaluate((element) => getComputedStyle(element).backgroundImage)));
	expect(artistBackgrounds[0]).not.toBe('none');
	expect(artistBackgrounds[1]).not.toBe('none');
	expect(artistBackgrounds[0]).not.toBe(artistBackgrounds[1]);
});

test('mobile routes stay inside the viewport and playback chrome remains usable', async ({ page }) => {
	await page.setViewportSize(mobileViewport);
	await page.emulateMedia({ colorScheme: 'dark' });
	await authenticatePage(page, 'admin');
	await expectDarkSurface(page, 'header');
	await expectDarkSurface(page, '.MuiBottomNavigation-root');
	await page.request.delete(apiUrl('/api/queue'));
	const stamp = Date.now();
	const title = `Mobile layout track with an intentionally long title ${stamp}`;
	const artist = `Mobile layout artist with an intentionally long name ${stamp}`;
	const album = `Mobile layout album ${stamp}`;
	const playlistName = `Mobile layout playlist ${stamp}`;
	const [track] = await uploadTracks(page.request, [{ title, artist, album, seconds: 20 }]);
	const playlistResponse = await page.request.post(apiUrl('/api/playlists'), {
		data: { name: playlistName, description: 'Mobile layout coverage' }
	});
	expect(playlistResponse.status(), await playlistResponse.text()).toBe(201);
	const playlist = await playlistResponse.json();
	const addResponse = await page.request.post(apiUrl(`/api/playlists/${playlist.id}/tracks`), {
		data: { trackId: track!.id }
	});
	expect(addResponse.status(), await addResponse.text()).toBe(201);

	const routes: [string, string, string][] = [
		['/', 'Home', 'mobile-home'],
		['/library', 'Library', 'mobile-library'],
		[`/library/${track!.id}`, title, 'mobile-track-detail'],
		['/artists', 'Artists', 'mobile-artists'],
		[`/artists/${track!.artists[0]!.id}`, artist, 'mobile-artist-detail'],
		['/playlists', 'Playlists', 'mobile-playlists'],
		[`/playlists/${playlist.id}`, playlistName, 'mobile-playlist-detail'],
		['/search', 'Search', 'mobile-search'],
		['/upload', 'Upload music', 'mobile-upload'],
		['/settings', 'Settings', 'mobile-settings'],
		['/admin', 'Admin', 'mobile-admin']
	];
	for (const [route, heading, screenshotName] of routes) {
		await gotoAndExpectHeading(page, route, heading);
		if (route === '/') await expect(page.getByText(title).first()).toBeVisible();
		if (route === '/library') await expectDarkSurface(page, '.MuiOutlinedInput-root');
		if (route === '/settings') await expectDarkSurface(page, '.MuiOutlinedInput-root');
		await expectNoHorizontalOverflow(page);
		await captureAuditScreenshot(page, screenshotName);
	}

	await page.goto(`/library/${track!.id}`);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	const playerBar = page.getByRole('region', { name: 'Player' });
	await expect(playerBar).toBeVisible();
	await expect(playerBar.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
	await expect(playerBar.getByRole('button', { name: 'Next', exact: true })).toBeVisible();
	await expect(playerBar.getByRole('button', { name: 'Queue', exact: true })).toBeVisible();
	await expect(playerBar.getByRole('button', { name: 'Shuffle', exact: true })).toBeHidden();
	await expect(playerBar.getByRole('button', { name: 'Repeat', exact: true })).toBeHidden();
	const titleBox = await playerBar.getByText(title).boundingBox();
	const pauseBox = await playerBar.getByRole('button', { name: 'Pause', exact: true }).boundingBox();
	expect(titleBox).not.toBeNull();
	expect(pauseBox).not.toBeNull();
	expect(titleBox!.x + titleBox!.width).toBeLessThanOrEqual(pauseBox!.x + 1);
	const playerBox = await playerBar.boundingBox();
	const navigationBox = await page.locator('.MuiBottomNavigation-root').boundingBox();
	expect(playerBox).not.toBeNull();
	expect(navigationBox).not.toBeNull();
	expect(playerBox!.y + playerBox!.height).toBeLessThanOrEqual(navigationBox!.y + 1);
	for (const buttonName of ['Pause', 'Next', 'Queue']) {
		const box = await playerBar.getByRole('button', { name: buttonName, exact: true }).boundingBox();
		expect(box).not.toBeNull();
		expect(box!.x).toBeGreaterThanOrEqual(0);
		expect(box!.x + box!.width).toBeLessThanOrEqual(mobileViewport.width);
	}
	await captureAuditScreenshot(page, 'mobile-player-bar', false);

	await playerBar.getByRole('button', { name: 'Open player', exact: true }).click();
	const playerDialog = page.getByRole('dialog');
	await expect(playerDialog.getByRole('button', { name: 'Shuffle', exact: true })).toBeVisible();
	await expect(playerDialog.getByRole('button', { name: 'Repeat', exact: true })).toBeVisible();
	await expectNoHorizontalOverflow(page);
	await captureAuditScreenshot(page, 'mobile-full-player', false);
	await playerDialog.getByRole('button', { name: 'Back', exact: true }).click();

	await playerBar.getByRole('button', { name: 'Queue', exact: true }).click();
	const queueDrawer = page.getByRole('presentation').filter({ hasText: 'Queue' }).last();
	await expect(queueDrawer.getByText(title)).toBeVisible();
	await expectNoHorizontalOverflow(page);
	await captureAuditScreenshot(page, 'mobile-queue', false);
});

test('desktop routes and playback chrome remain balanced at wide viewport', async ({ page }) => {
	const desktopViewport = { width: 1440, height: 900 };
	await page.setViewportSize(desktopViewport);
	await authenticatePage(page, 'admin');
	await page.request.delete(apiUrl('/api/queue'));
	const stamp = Date.now();
	const title = `Desktop layout track with an intentionally long title ${stamp}`;
	const artist = `Desktop layout artist ${stamp}`;
	const [track] = await uploadTracks(page.request, [{ title, artist, album: `Desktop layout album ${stamp}`, seconds: 20 }]);

	const routes: [string, string, string][] = [
		['/', 'Home', 'desktop-home'],
		['/library', 'Library', 'desktop-library'],
		[`/library/${track!.id}`, title, 'desktop-track-detail'],
		['/artists', 'Artists', 'desktop-artists'],
		['/playlists', 'Playlists', 'desktop-playlists'],
		['/search', 'Search', 'desktop-search'],
		['/settings', 'Settings', 'desktop-settings'],
		['/admin', 'Admin', 'desktop-admin']
	];
	for (const [route, heading, screenshotName] of routes) {
		await gotoAndExpectHeading(page, route, heading);
		if (route === '/') await expect(page.getByText(title).first()).toBeVisible();
		await expectNoHorizontalOverflow(page);
		await captureAuditScreenshot(page, screenshotName);
	}

	await page.goto(`/library/${track!.id}`);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	const playerBar = page.getByRole('region', { name: 'Player' });
	await expect(playerBar).toBeVisible();
	await expect(playerBar.getByRole('button', { name: 'Shuffle', exact: true })).toBeVisible();
	await expect(playerBar.getByRole('button', { name: 'Repeat', exact: true })).toBeVisible();
	await expect(playerBar.getByLabel('Seek')).toBeVisible();
	await expect(playerBar.getByLabel('Volume')).toBeVisible();
	await captureAuditScreenshot(page, 'desktop-player-bar', false);
});
