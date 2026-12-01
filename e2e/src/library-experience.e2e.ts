import { expect, test, type Page } from '@playwright/test';
import { authenticatePage, createApiSession, uploadTrack } from './helpers/api';

async function swipeBackFromLeftEdge(page: Page) {
	await page.evaluate(() => {
		const target = document.elementFromPoint(4, 420) ?? document.body;
		const touch = (x: number, y: number) => new Touch({ identifier: 7, target, clientX: x, clientY: y });
		const dispatch = (type: string, x: number, y: number, active: boolean) => {
			const changed = [touch(x, y)];
			target.dispatchEvent(new TouchEvent(type, {
				touches: active ? changed : [],
				targetTouches: active ? changed : [],
				changedTouches: changed,
				bubbles: true,
				cancelable: true
			}));
		};
		dispatch('touchstart', 4, 420, true);
		dispatch('touchmove', 38, 424, true);
		dispatch('touchmove', 104, 428, true);
		dispatch('touchend', 104, 428, false);
	});
}

async function uploadManyTracks(stamp: number, count: number) {
	const inputs = Array.from({ length: count }, (_, index) => ({
		title: `Stream ${stamp} ${String(index + 1).padStart(3, '0')}`,
		artist: `Stream Artist ${stamp} ${index + 1}`,
		seconds: 0.2
	}));
	const api = await createApiSession('admin');
	try {
		const tracks = [];
		for (let offset = 0; offset < inputs.length; offset += 8) {
			const batch = inputs.slice(offset, offset + 8);
			tracks.push(...await Promise.all(batch.map((input) => uploadTrack(api, input))));
		}
		return tracks;
	} finally {
		await api.dispose();
	}
}

test('mobile track detail exposes an in-app return control inside the viewport', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await authenticatePage(page, 'member');
	const stamp = Date.now();
	const [track] = await Promise.all([
		uploadTrack(page.request, {
			title: `Return detail ${stamp}`,
			artist: 'Return Artist',
			seconds: 1
		})
	]);

	await page.goto(`/library/${track!.id}`);
	const back = page.getByRole('button', { name: 'Back to library' });
	await expect(back).toBeVisible();
	const box = await back.boundingBox();
	expect(box).not.toBeNull();
	expect(box!.x).toBeGreaterThanOrEqual(0);
	expect(box!.y).toBeGreaterThanOrEqual(0);
	expect(box!.y + box!.height).toBeLessThanOrEqual(844);
	await back.click();
	await expect(page).toHaveURL(/\/library$/);

	await page.getByRole('link', { name: `Return detail ${stamp}` }).click();
	await expect(page).toHaveURL(new RegExp(`/library/${track!.id}$`));
	await swipeBackFromLeftEdge(page);
	await expect(page).toHaveURL(/\/library$/);

	await page.goto(`/library/${track!.id}`);
	await expect(page.getByRole('button', { name: 'Back to library' })).toBeVisible();
	await swipeBackFromLeftEdge(page);
	await expect(page).toHaveURL(/\/library$/);
});

test('library streams every page in the background and restores its local copy', async ({ page }) => {
	test.setTimeout(120_000);
	await authenticatePage(page, 'admin');
	await page.addInitScript(() => {
		const nativeFetch = window.fetch.bind(window);
		window.fetch = (input, init) => {
			const rawUrl = typeof input === 'string' ? input : input instanceof Request ? input.url : String(input);
			const url = new URL(rawUrl, window.location.origin);
			if (window.localStorage.getItem('r-listener-e2e-offline-tracks') === '1' && (url.pathname === '/api/tracks' || url.pathname === '/api/auth/session')) {
				return Promise.reject(new TypeError('Offline track list'));
			}
			return nativeFetch(input, init);
		};
	});
	const stamp = Date.now();
	const tracks = await uploadManyTracks(stamp, 101);
	expect(tracks).toHaveLength(101);

	await page.goto('/library');
	await page.getByLabel('Search tracks').fill(`Stream ${stamp}`);
	await expect(page.getByText('101 tracks', { exact: true })).toBeVisible({ timeout: 25_000 });
	await expect(page.getByText('End of library')).toHaveCount(0);

	type PersistedQuerySnapshot = {
		queryKey?: unknown;
		state?: { data?: { pages?: unknown[] } };
	};
	await expect.poll(async () => page.evaluate(async ({ expectedQuery, expectedFirstTitle, expectedLastTitle }) => {
		const database = await new Promise<IDBDatabase>((resolve, reject) => {
			const request = indexedDB.open('keyval-store');
			request.onerror = () => reject(request.error);
			request.onsuccess = () => resolve(request.result);
		});
		if (!database.objectStoreNames.contains('keyval')) {
			database.close();
			return false;
		}
		const value = await new Promise<unknown>((resolve, reject) => {
			const request = database.transaction('keyval', 'readonly').objectStore('keyval').get('r-listener-library-cache');
			request.onerror = () => reject(request.error);
			request.onsuccess = () => resolve(request.result);
		});
		database.close();
		if (typeof value !== 'string') return false;
		const persisted = JSON.parse(value) as { clientState?: { queries?: PersistedQuerySnapshot[] } };
		return (persisted.clientState?.queries ?? []).some((query) => {
			const data = JSON.stringify(query.state?.data);
			return JSON.stringify(query.queryKey).includes(`"q":"${expectedQuery}"`) &&
				(query.state?.data?.pages?.length ?? 0) === 2 &&
				data.includes(expectedFirstTitle) &&
				data.includes(expectedLastTitle);
		});
	}, { expectedQuery: `Stream ${stamp}`, expectedFirstTitle: `Stream ${stamp} 001`, expectedLastTitle: `Stream ${stamp} 101` }), { timeout: 10_000 }).toBe(true);

	await page.evaluate(() => window.localStorage.setItem('r-listener-e2e-offline-tracks', '1'));
	await page.reload();
	await page.getByLabel('Search tracks').fill(`Stream ${stamp}`);
	await expect(page.getByText('101 tracks', { exact: true })).toBeVisible({ timeout: 15_000 });
	await expect(page.getByText(`Stream ${stamp} 001`).first()).toBeVisible();
	await expect(page.getByText('Offline copy. Reconnect to sync changes.')).toBeVisible();
	await page.evaluate(() => window.localStorage.removeItem('r-listener-e2e-offline-tracks'));
	await page.getByRole('button', { name: 'Retry' }).click();
	await expect(page.getByText('Offline copy. Reconnect to sync changes.')).toBeHidden();
});
