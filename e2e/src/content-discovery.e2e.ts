import { expect, test } from '@playwright/test';
import { apiUrl, authenticatePage, createApiSession, uploadTracks } from './helpers/api';

test('playlists can be created, filled, reordered, edited, emptied, and deleted', async ({ page }) => {
	await authenticatePage(page, 'member');
	const stamp = Date.now();
	const api = await createApiSession('admin');
	const tracks = await uploadTracks(api, [
		{ title: `Playlist Alpha ${stamp}`, artist: `Playlist Artist ${stamp}`, seconds: 12 },
		{ title: `Playlist Beta ${stamp}`, artist: `Playlist Artist ${stamp}`, seconds: 12 },
		{ title: `Playlist Gamma ${stamp}`, artist: `Playlist Artist ${stamp}`, seconds: 12 }
	]);
	await api.dispose();
	const originalName = `E2E Playlist ${stamp}`;
	const renamed = `E2E Playlist Renamed ${stamp}`;

	await page.goto('/playlists');
	await page.getByRole('button', { name: 'Create playlist' }).first().click();
	const createDialog = page.getByRole('dialog');
	await createDialog.getByLabel('Name').fill(originalName);
	await createDialog.getByLabel('Description (optional)').fill('Behavioral coverage playlist');
	await createDialog.getByRole('button', { name: 'Create' }).click();
	await expect(page.getByText(originalName)).toBeVisible();
	await page.getByText(originalName).click();
	await expect(page.getByRole('heading', { name: originalName })).toBeVisible();
	await expect(page.getByText('This playlist is empty.')).toBeVisible();

	await page.getByRole('button', { name: 'Add music' }).click();
	const addDialog = page.getByRole('dialog');
	for (const track of tracks.slice(0, 2)) {
		await addDialog.getByLabel('Search tracks').fill(track.title);
		await expect(addDialog.getByText(track.title)).toBeVisible();
		await addDialog.getByText(track.title).click();
	}
	await addDialog.getByRole('button', { name: /Add selected/ }).click();
	await expect(page.getByText('2 tracks')).toBeVisible();
	await expect(page.getByText(tracks[0]!.title).first()).toBeVisible();
	await expect(page.getByText(tracks[1]!.title).first()).toBeVisible();
	await expect(page.getByText(`Playlist Artist ${stamp}`).first()).toBeVisible();

	const firstRow = page.locator('li').filter({ hasText: tracks[0]!.title }).first();
	const secondRow = page.locator('li').filter({ hasText: tracks[1]!.title }).first();
	await secondRow.dragTo(firstRow);
	await expect.poll(async () => {
		const response = await page.request.get(apiUrl(`/api/playlists/${page.url().split('/').pop()}/tracks`));
		if (!response.ok()) return [];
		const body = await response.json();
		return body.items.map((item: { track: { title: string } }) => item.track.title);
	}).toEqual([tracks[1]!.title, tracks[0]!.title]);

	await page.getByRole('button', { name: 'Edit' }).click();
	const editDialog = page.getByRole('dialog');
	await editDialog.getByLabel('Name').fill(renamed);
	await editDialog.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('heading', { name: renamed })).toBeVisible();

	await page.locator('li').filter({ hasText: tracks[0]!.title }).getByLabel('Remove from playlist').click();
	await expect(page.getByText(tracks[0]!.title)).toBeHidden();
	await expect(page.getByText('1 track')).toBeVisible();

	await page.getByRole('button', { name: 'Delete playlist' }).click();
	const deleteDialog = page.getByRole('dialog');
	await deleteDialog.getByRole('button', { name: 'Delete', exact: true }).click();
	await expect(page).toHaveURL(/\/playlists$/);
	await expect(page.getByText(renamed)).toBeHidden();
});

test('home, artists, and global search expose the same library graph', async ({ page }) => {
	await authenticatePage(page, 'member');
	const stamp = Date.now();
	const artist = `Discovery Artist ${stamp}`;
	const api = await createApiSession('admin');
	const [track] = await uploadTracks(api, [{
		title: `Discovery Track ${stamp}`,
		artist,
		album: `Discovery Album ${stamp}`,
		seconds: 30
	}]);
	const playlistName = `Discovery Playlist ${stamp}`;
	const playlistResponse = await api.post(apiUrl('/api/playlists'), {
		data: { name: playlistName, description: 'Discovery coverage' }
	});
	expect(playlistResponse.status(), await playlistResponse.text()).toBe(201);
	const playlist = await playlistResponse.json();
	const addResponse = await api.post(apiUrl(`/api/playlists/${playlist.id}/tracks`), {
		data: { trackId: track!.id }
	});
	expect(addResponse.status(), await addResponse.text()).toBe(201);
	const telemetry = await page.request.post(apiUrl('/api/playback-events'), {
		data: {
			events: [{
				trackId: track!.id,
				playlistId: playlist.id,
				startedAt: new Date().toISOString(),
				positionMs: 12_000,
				event: 'progress'
			}]
		}
	});
	expect(telemetry.status(), await telemetry.text()).toBe(204);

	await page.goto('/');
	await expect(page.getByRole('heading', { name: 'Continue listening' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Recently added' })).toBeVisible();
	await expect(page.getByText(track!.title).first()).toBeVisible();
	await expect(page.getByText(playlistName).first()).toBeVisible();

	await page.goto('/artists');
	await page.getByLabel('Search artists').fill(artist);
	await expect(page.getByText(artist)).toBeVisible();
	await page.getByText(artist).click();
	await expect(page.getByRole('heading', { name: artist })).toBeVisible();
	await expect(page.getByText(track!.title)).toBeVisible();
	await expect(page.getByText('1 track')).toBeVisible();

	await page.goto('/search');
	await page.getByPlaceholder('Search tracks and playlists').fill('Discovery');
	await expect(page.getByRole('heading', { name: 'Tracks' })).toBeVisible();
	await expect(page.getByText(track!.title).first()).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Artists' })).toBeVisible();
	await expect(page.getByText(artist).first()).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Playlists' })).toBeVisible();
	await expect(page.getByText(playlistName).first()).toBeVisible();
	await api.dispose();
});
