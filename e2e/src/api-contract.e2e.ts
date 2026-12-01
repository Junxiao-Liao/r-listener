import { expect, request as playwrightRequest, test } from '@playwright/test';
import { apiUrl, createApiSession, createWav, uploadTrack, uploadTracks } from './helpers/api';

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

test('session, preferences, and tenant switching round trip through the typed API', async () => {
	const api = await createApiSession('admin');
	const session = await api.get(apiUrl('/api/auth/session'));
	expect(session.status()).toBe(200);
	const sessionBody = await session.json();
	expect(sessionBody.user.username).toBe('admin');
	expect(sessionBody.activeTenantId).toBe('tnt_00000000-0000-7000-8000-000000000001');
	expect(sessionBody.tenants).toHaveLength(2);

	const freshSignin = await api.post(apiUrl('/api/auth/signin'), {
		data: { username: 'admin', password: 'SeedAdmin123!' }
	});
	expect(freshSignin.status(), await freshSignin.text()).toBe(200);
	expect((await freshSignin.json()).activeTenantId).toBeNull();

	const patch = await api.patch(apiUrl('/api/me/preferences'), {
		data: { autoPlayNext: false, preferSyncedLyrics: false, defaultLibrarySort: 'title:asc' }
	});
	expect(patch.status(), await patch.text()).toBe(200);
	const preferences = await patch.json();
	expect(preferences.autoPlayNext).toBe(false);
	expect(preferences.preferSyncedLyrics).toBe(false);
	expect(preferences.defaultLibrarySort).toBe('title:asc');

	const invalid = await api.patch(apiUrl('/api/me/preferences'), {
		data: { defaultLibrarySort: 'artist:asc' }
	});
	expect(invalid.status()).toBe(400);
	expect((await invalid.json()).error.code).toBe('validation_failed');

	const restore = await api.patch(apiUrl('/api/me/preferences'), {
		data: { autoPlayNext: true, preferSyncedLyrics: true, defaultLibrarySort: 'createdAt:desc' }
	});
	expect(restore.status(), await restore.text()).toBe(200);

	const secondary = await api.post(apiUrl('/api/auth/switch-tenant'), {
		data: { tenantId: 'tnt_00000000-0000-7000-8000-000000000002' }
	});
	expect(secondary.status(), await secondary.text()).toBe(200);
	const switched = await api.get(apiUrl('/api/auth/session'));
	expect((await switched.json()).activeTenantId).toBe('tnt_00000000-0000-7000-8000-000000000002');
	await api.post(apiUrl('/api/auth/switch-tenant'), {
		data: { tenantId: 'tnt_00000000-0000-7000-8000-000000000001' }
	});
	await api.dispose();
});

test('track upload, cover retrieval, cursor pagination, validation, and range streaming work', async () => {
	const api = await createApiSession('admin');
	const stamp = Date.now();
	const titles = [`API Alpha ${stamp}`, `API Beta ${stamp}`, `API Gamma ${stamp}`];
	const tracks = await uploadTracks(api, titles.map((title, index) => ({ title, artist: 'Cursor Artist', seconds: 2, trackNumber: index + 1 })));
	expect(tracks[0]!.artists.map((artist) => artist.name)).toEqual(['Cursor Artist']);

	const cover = await api.post(apiUrl('/api/tracks'), {
		multipart: {
			file: { name: 'covered.wav', mimeType: 'audio/wav', buffer: createWav(1) },
			cover: { name: 'cover.png', mimeType: 'image/png', buffer: png },
			title: `API Covered ${stamp}`,
			artistNames: 'Cover Artist'
		}
	});
	expect(cover.status(), await cover.text()).toBe(201);
	const covered = await cover.json();
	const coverResponse = await api.get(apiUrl(`/api/tracks/${covered.id}/cover`));
	expect(coverResponse.status()).toBe(200);
	expect(coverResponse.headers()['content-type']).toBe('image/png');

	const firstPage = await api.get(apiUrl('/api/tracks?q=Cursor%20Artist&sort=title:asc&limit=2'));
	expect(firstPage.status(), await firstPage.text()).toBe(200);
	const first = await firstPage.json();
	expect(first.items).toHaveLength(2);
	expect(first.items.map((track: { title: string }) => track.title)).toEqual(titles.slice(0, 2).sort());
	expect(first.nextCursor).toBeTruthy();

	const secondPage = await api.get(apiUrl(`/api/tracks?q=Cursor%20Artist&sort=title:asc&limit=2&cursor=${encodeURIComponent(first.nextCursor)}`));
	expect(secondPage.status(), await secondPage.text()).toBe(200);
	const second = await secondPage.json();
	expect(second.items).toHaveLength(1);
	expect(second.nextCursor).toBeNull();

	const mismatch = await api.get(apiUrl(`/api/tracks?q=other&sort=title:asc&limit=2&cursor=${encodeURIComponent(first.nextCursor)}`));
	expect(mismatch.status()).toBe(400);
	expect((await mismatch.json()).error.code).toBe('validation_failed');

	const invalidSort = await api.get(apiUrl('/api/tracks?sort=artist:asc'));
	expect(invalidSort.status()).toBe(400);
	expect((await invalidSort.json()).error.fields.sort).toBeTruthy();

	const stream = await api.get(apiUrl(`/api/tracks/${tracks[0]!.id}/stream`));
	expect(stream.status()).toBe(200);
	expect(stream.headers()['content-type']).toBe('audio/wav');
	expect(stream.headers()['accept-ranges']).toBe('bytes');
	expect(stream.headers()['cache-control']).toBe('private, max-age=3600, no-transform');
	expect(stream.headers()['etag']).toBeTruthy();
	const totalSize = createWav(2).byteLength;
	expect(stream.headers()['content-length']).toBe(String(totalSize));

	const ranged = await api.get(apiUrl(`/api/tracks/${tracks[0]!.id}/stream`), {
		headers: { Range: 'bytes=0-99' }
	});
	expect(ranged.status()).toBe(206);
	expect(ranged.headers()['content-range']).toBe(`bytes 0-99/${totalSize}`);
	expect(ranged.headers()['content-length']).toBe('100');
	expect(ranged.headers()['cache-control']).toBe('private, max-age=3600, no-transform');
	expect((await ranged.body()).byteLength).toBe(100);

	const suffix = await api.get(apiUrl(`/api/tracks/${tracks[0]!.id}/stream`), {
		headers: { Range: 'bytes=-100' }
	});
	expect(suffix.status()).toBe(206);
	expect(suffix.headers()['content-range']).toBe(`bytes ${totalSize - 100}-${totalSize - 1}/${totalSize}`);
	expect((await suffix.body()).byteLength).toBe(100);

	const openEnded = await api.get(apiUrl(`/api/tracks/${tracks[0]!.id}/stream`), {
		headers: { Range: 'bytes=100-' }
	});
	expect(openEnded.status()).toBe(206);
	expect(openEnded.headers()['content-range']).toBe(`bytes 100-${totalSize - 1}/${totalSize}`);
	expect(openEnded.headers()['content-length']).toBe(String(totalSize - 100));

	const unsatisfiable = await api.get(apiUrl(`/api/tracks/${tracks[0]!.id}/stream`), {
		headers: { Range: `bytes=${totalSize}-` }
	});
	expect(unsatisfiable.status()).toBe(416);
	expect(unsatisfiable.headers()['content-range']).toBe(`bytes */${totalSize}`);

	const inverted = await api.get(apiUrl(`/api/tracks/${tracks[0]!.id}/stream`), {
		headers: { Range: 'bytes=100-99' }
	});
	expect(inverted.status()).toBe(416);

	const ticketResponse = await api.get(apiUrl(`/api/tracks/${tracks[0]!.id}/stream-ticket`));
	expect(ticketResponse.status(), await ticketResponse.text()).toBe(200);
	const ticket = await ticketResponse.json();
	expect(ticket.url).toContain(`/api/tracks/${tracks[0]!.id}/stream?`);
	expect(new Date(ticket.expiresAt).getTime()).toBeGreaterThan(Date.now());

	const anonymous = await playwrightRequest.newContext();
	const signed = await anonymous.get(apiUrl(ticket.url));
	expect(signed.status()).toBe(200);
	expect(signed.headers()['content-length']).toBe(String(totalSize));
	expect((await signed.body()).byteLength).toBe(totalSize);

	const invalidSignature = await anonymous.get(apiUrl(ticket.url.replace(/signature=[^&]+/, 'signature=invalid')));
	expect(invalidSignature.status()).toBe(401);
	await anonymous.dispose();

	const unsupported = await api.post(apiUrl('/api/tracks'), {
		multipart: {
			file: { name: `unsupported-${stamp}.ogg`, mimeType: 'audio/ogg', buffer: createWav(1) },
			title: `Unsupported Ogg ${stamp}`
		}
	});
	expect(unsupported.status()).toBe(415);
	await api.dispose();
});

test('bulk queue sync accepts local item ids, reconciles order and current item, and survives reload', async () => {
	const api = await createApiSession('member');
	const stamp = Date.now();
	const tracks = await uploadTracks(api, [
		{ title: `Queue One ${stamp}`, artist: 'Queue Artist' },
		{ title: `Queue Two ${stamp}`, artist: 'Queue Artist' },
		{ title: `Queue Three ${stamp}`, artist: 'Queue Artist' }
	]);
	const localIds = tracks.map(() => `qi_${crypto.randomUUID()}`);
	const initial = await api.put(apiUrl('/api/queue/sync'), {
		data: {
			items: tracks.map((track, index) => ({
				itemId: localIds[index],
				trackId: track.id,
				isCurrent: index === 0
			}))
		}
	});
	expect(initial.status(), await initial.text()).toBe(200);
	const initialState = await initial.json();
	expect(initialState.items.map((item: { id: string }) => item.id)).toEqual(localIds);
	expect(initialState.currentItemId).toBe(localIds[0]);
	expect(initialState.items[0].track.artists.map((artist: { name: string }) => artist.name)).toEqual(['Queue Artist']);

	const reordered = await api.put(apiUrl('/api/queue/sync'), {
		data: {
			items: [2, 0, 1].map((trackIndex) => ({
				itemId: localIds[trackIndex],
				trackId: tracks[trackIndex]!.id,
				isCurrent: trackIndex === 2
			}))
		}
	});
	expect(reordered.status(), await reordered.text()).toBe(200);
	const reorderedState = await reordered.json();
	expect(reorderedState.items.map((item: { id: string }) => item.id)).toEqual([localIds[2], localIds[0], localIds[1]]);
	expect(reorderedState.currentItemId).toBe(localIds[2]);

	const reload = await api.get(apiUrl('/api/queue'));
	expect(reload.status()).toBe(200);
	expect((await reload.json()).items.map((item: { id: string }) => item.id)).toEqual([localIds[2], localIds[0], localIds[1]]);

	const invalidCurrent = await api.put(apiUrl('/api/queue/sync'), {
		data: {
			items: tracks.map((track, index) => ({ itemId: localIds[index], trackId: track.id, isCurrent: index < 2 }))
		}
	});
	expect(invalidCurrent.status()).toBe(400);
	expect((await invalidCurrent.json()).error.code).toBe('validation_failed');
	await api.dispose();
});

test('playback telemetry feeds recent tracks, continue listening, home aggregation, and global search', async () => {
	const api = await createApiSession('member');
	const stamp = Date.now();
	const title = `Telemetry ${stamp}`;
	const track = await uploadTrack(api, { title, artist: `Telemetry Artist ${stamp}`, album: 'Telemetry Album', seconds: 30 });
	const event = await api.post(apiUrl('/api/playback-events'), {
		data: {
			events: [{
				trackId: track.id,
				startedAt: new Date().toISOString(),
				positionMs: 1200,
				event: 'progress',
				playlistId: null
			}]
		}
	});
	expect(event.status(), await event.text()).toBe(204);

	const continueResponse = await api.get(apiUrl('/api/me/continue-listening'));
	expect(continueResponse.status()).toBe(200);
	const continuing = await continueResponse.json();
	expect(continuing.items.some((item: { track: { id: string }; lastPositionMs: number }) => item.track.id === track.id && item.lastPositionMs === 1200)).toBe(true);
	expect(continuing.items[0].track.artists.map((artist: { name: string }) => artist.name)).toContain(`Telemetry Artist ${stamp}`);

	const recentResponse = await api.get(apiUrl('/api/me/recent-tracks'));
	expect(recentResponse.status()).toBe(200);
	expect((await recentResponse.json()).items.some((item: { track: { id: string } }) => item.track.id === track.id)).toBe(true);

	const home = await api.get(apiUrl('/api/home'));
	expect(home.status(), await home.text()).toBe(200);
	const homeBody = await home.json();
	expect(homeBody.continueListening.some((item: { track: { id: string } }) => item.track.id === track.id)).toBe(true);
	expect(homeBody.recentlyAdded.some((item: { id: string }) => item.id === track.id)).toBe(true);

	const search = await api.get(apiUrl(`/api/search?q=${encodeURIComponent(`Telemetry Artist ${stamp}`)}`));
	expect(search.status(), await search.text()).toBe(200);
	const results = await search.json();
	expect(results.tracks.some((item: { id: string }) => item.id === track.id)).toBe(true);
	expect(results.artists.some((item: { name: string }) => item.name === `Telemetry Artist ${stamp}`)).toBe(true);

	const emptySearch = await api.get(apiUrl('/api/search'));
	expect(emptySearch.status()).toBe(400);
	await api.dispose();
});
