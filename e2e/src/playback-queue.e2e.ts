import { expect, test } from '@playwright/test';
import { apiUrl, authenticatePage, uploadTracks } from './helpers/api';

test('playback transport and local-first queue reconcile with the server', async ({ page }) => {
	await authenticatePage(page, 'member');
	await page.request.delete(apiUrl('/api/queue'));
	const stamp = Date.now();
	const tracks = await uploadTracks(page.request, [
		{ title: `Playback One ${stamp}`, artist: 'Playback Artist', seconds: 20 },
		{ title: `Playback Two ${stamp}`, artist: 'Playback Artist', seconds: 20 },
		{ title: `Playback Three ${stamp}`, artist: 'Playback Artist', seconds: 20 }
	]);
	const added = await page.request.post(apiUrl('/api/queue/items'), {
		data: { trackIds: tracks.map((track) => track.id) }
	});
	expect(added.status(), await added.text()).toBe(201);
	const queued = await page.request.get(apiUrl('/api/queue'));
	const queuedBody = await queued.json();
	const firstItemId = queuedBody.items[0].id;
	const current = await page.request.patch(apiUrl(`/api/queue/items/${firstItemId}`), {
		data: { isCurrent: true }
	});
	expect(current.status(), await current.text()).toBe(200);
	await page.goto('/library');
	await expect(page.getByText(`Playback One ${stamp}`).last()).toBeVisible({ timeout: 15000 });
	const playerBar = page.getByRole('region', { name: 'Player' });
	await playerBar.getByRole('button', { name: 'Play', exact: true }).click();
	await expect(playerBar.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
	await playerBar.getByRole('button', { name: 'Pause', exact: true }).click();
	await expect(playerBar.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
	await playerBar.getByRole('button', { name: 'Next', exact: true }).click();
	await expect(page.getByText(`Playback Two ${stamp}`).last()).toBeVisible();
	await playerBar.getByRole('button', { name: 'Queue', exact: true }).click();
	const drawer = page.getByRole('presentation').filter({ hasText: 'Queue' }).last();
	await expect(drawer.getByText(`Playback Three ${stamp}`)).toBeVisible();
	await expect(drawer.getByText('3 tracks')).toBeVisible();

	await expect.poll(async () => {
		const response = await page.request.get(apiUrl('/api/queue'));
		if (!response.ok()) return [];
		const body = await response.json();
		return body.items.map((item: { track: { title: string } }) => item.track.title);
	}, { timeout: 5000 }).toEqual([
		`Playback One ${stamp}`,
		`Playback Two ${stamp}`,
		`Playback Three ${stamp}`
	]);

	await drawer.getByRole('button', { name: 'Clear queue' }).click();
	const confirmation = page.getByRole('dialog');
	await confirmation.getByRole('button', { name: 'Clear queue' }).click();
	await expect(page.getByText('Your queue is empty.')).toBeVisible();
	await expect.poll(async () => {
		const response = await page.request.get(apiUrl('/api/queue'));
		const body = await response.json();
		return body.items.length;
	}, { timeout: 5000 }).toBe(0);
});

test('looped playback advances through a direct-stream handoff without an ended event dependency', async ({ page }) => {
	await authenticatePage(page, 'member');
	await page.request.delete(apiUrl('/api/queue'));
	const stamp = Date.now();
	const tracks = await uploadTracks(page.request, [
		{ title: `Wrap One ${stamp}`, artist: 'Wrap Artist', seconds: 2 },
		{ title: `Wrap Two ${stamp}`, artist: 'Wrap Artist', seconds: 2 }
	]);
	const added = await page.request.post(apiUrl('/api/queue/items'), {
		data: { trackIds: tracks.map((track) => track.id) }
	});
	expect(added.status(), await added.text()).toBe(201);
	const queued = await page.request.get(apiUrl('/api/queue'));
	const queuedBody = await queued.json();
	await page.request.patch(apiUrl(`/api/queue/items/${queuedBody.items[0].id}`), {
		data: { isCurrent: true }
	});
	await page.goto('/library');
	const playerBar = page.getByRole('region', { name: 'Player' });
	await playerBar.getByRole('button', { name: 'Play', exact: true }).click();
	const audio = page.locator('audio');
	await expect.poll(() => audio.evaluate((element) => (element as HTMLAudioElement).duration)).toBeGreaterThan(0);
	await expect.poll(() => audio.evaluate((element) => (element as HTMLAudioElement).paused)).toBe(false);
	await audio.evaluate((element) => {
		const media = element as HTMLAudioElement;
		media.currentTime = Math.max(0, media.duration - 0.15);
	});
	await expect.poll(() => audio.evaluate((element) => (element as HTMLAudioElement).dataset.trackId), { timeout: 10000 }).toBe(tracks[1]!.id);
	await expect.poll(() => audio.evaluate((element) => (element as HTMLAudioElement).paused)).toBe(false);
	expect(await audio.evaluate((element) => (element as HTMLAudioElement).loop)).toBe(true);
	expect(await audio.evaluate((element) => (element as HTMLAudioElement).dataset.sourceUrl)).toContain(`/api/tracks/${tracks[1]!.id}/stream`);
	await expect(page.getByText(`Wrap Two ${stamp}`).last()).toBeVisible();
});

test('synced lyrics render in the full player and support seek interactions', async ({ page }) => {
	await authenticatePage(page, 'member');
	await page.request.delete(apiUrl('/api/queue'));
	const stamp = Date.now();
	const [track] = await uploadTracks(page.request, [{
		title: `Lyrics Playback ${stamp}`,
		artist: 'Lyrics Artist',
		seconds: 8,
		lyricsLrc: '[00:00.00]opening line\n[00:04.00]later line'
	}]);
	await page.goto(`/library/${track!.id}`);
	await page.locator('button').filter({ hasText: 'Play' }).first().click();
	await page.getByRole('region', { name: 'Player' }).getByRole('button', { name: 'Open player', exact: true }).click();
	await page.getByRole('tab', { name: 'Lyrics' }).click();
	const dialog = page.getByRole('dialog');
	await expect(dialog.getByText('opening line', { exact: true })).toBeVisible();
	await expect(dialog.getByText('later line', { exact: true })).toBeVisible();
	await dialog.getByText('later line', { exact: true }).click();
	await expect(page.locator('audio')).toHaveJSProperty('paused', false);
});
