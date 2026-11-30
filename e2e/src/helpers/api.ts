import { expect, request as playwrightRequest, type APIRequestContext, type Page } from '@playwright/test';

export const e2ePassword = 'SeedAdmin123!';
export const apiOrigin = process.env.E2E_API_URL ?? 'http://127.0.0.1:8787';
export const defaultTenantId = 'tnt_00000000-0000-7000-8000-000000000001';
export const sessionTokens = {
	admin: 'e2e-admin-session-token',
	member: 'e2e-member-session-token',
	viewer: 'e2e-viewer-session-token',
	demo: 'e2e-demo-session-token'
} as const;

export type Track = {
	id: string;
	title: string;
	artists: { id: string; name: string }[];
	album: string | null;
	trackNumber: number | null;
	genre: string | null;
	year: number | null;
	durationMs: number | null;
	coverUrl: string | null;
	lyricsLrc: string | null;
	lyricsStatus: string;
	status: string;
};

export function apiUrl(path: string) {
	return `${apiOrigin}${path}`;
}


export type SessionUser = keyof typeof sessionTokens;

export async function createApiSession(user: SessionUser = 'admin') {
	return playwrightRequest.newContext({
		baseURL: apiOrigin,
		extraHTTPHeaders: { Cookie: `session=${sessionTokens[user]}` }
	});
}

export async function authenticatePage(page: Page, user: SessionUser = 'admin') {
	const baseUrl = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173';
	await page.context().addCookies([
		{ name: 'session', value: sessionTokens[user], url: baseUrl },
		{ name: 'session', value: sessionTokens[user], url: apiOrigin }
	]);
	await page.goto('/');
	await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible();
}

export async function signInThroughWorkspace(page: Page, username: string, password = e2ePassword) {
	await page.goto('/signin');
	await page.getByLabel('Username').fill(username);
	await page.getByLabel('Password').fill(password);
	await page.getByRole('button', { name: 'Sign in' }).click();
	await expect(page).toHaveURL(/\/$/);
	await page.getByRole('button', { name: /Default/ }).click();
	await page.getByRole('button', { name: 'Continue' }).click();
	await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible();
}

export async function signInApi(api: APIRequestContext, username = 'admin') {
	const response = await api.post(apiUrl('/api/auth/signin'), {
		data: { username, password: e2ePassword }
	});
	expect(response.status(), await response.text()).toBe(200);
	return response;
}

export async function signInPage(page: Page, username = 'admin') {
	await page.goto('/signin');
	await page.getByLabel('Username').fill(username);
	await page.getByLabel('Password').fill(e2ePassword);
	await page.getByRole('button', { name: 'Sign in' }).click();
	await expect(page).toHaveURL(/\/$/);
	const switchResponse = await page.request.post(apiUrl('/api/auth/switch-tenant'), {
		data: { tenantId: defaultTenantId }
	});
	expect(switchResponse.status(), await switchResponse.text()).toBe(200);
	await page.reload();
	await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible();
}

export function createWav(seconds = 2, frequency = 440) {
	const sampleRate = 8000;
	const samples = Math.floor(sampleRate * seconds);
	const dataBytes = samples * 2;
	const buffer = Buffer.alloc(44 + dataBytes);
	buffer.write('RIFF', 0);
	buffer.writeUInt32LE(36 + dataBytes, 4);
	buffer.write('WAVE', 8);
	buffer.write('fmt ', 12);
	buffer.writeUInt32LE(16, 16);
	buffer.writeUInt16LE(1, 20);
	buffer.writeUInt16LE(1, 22);
	buffer.writeUInt32LE(sampleRate, 24);
	buffer.writeUInt32LE(sampleRate * 2, 28);
	buffer.writeUInt16LE(2, 32);
	buffer.writeUInt16LE(16, 34);
	buffer.write('data', 36);
	buffer.writeUInt32LE(dataBytes, 40);
	for (let index = 0; index < samples; index += 1) {
		const value = Math.sin((index / sampleRate) * frequency * Math.PI * 2) * 0.25;
		buffer.writeInt16LE(Math.round(value * 32767), 44 + index * 2);
	}
	return buffer;
}

export async function uploadTrack(
	api: APIRequestContext,
	input: {
		title: string;
		artist?: string;
		album?: string;
		seconds?: number;
		lyricsLrc?: string;
		trackNumber?: number;
		genre?: string;
		year?: number;
	}
) {
	const seconds = input.seconds ?? 2;
	const create = await api.post(apiUrl('/api/tracks'), {
		multipart: {
			file: {
				name: `${input.title}.wav`,
				mimeType: 'audio/wav',
				buffer: createWav(seconds)
			},
			title: input.title,
			artistNames: input.artist ?? 'E2E Artist',
			album: input.album ?? 'E2E Album'
		}
	});
	expect(create.status(), await create.text()).toBe(201);
	const pending = await create.json() as Track;
	const finalizeBody: Record<string, string | number> = { durationMs: seconds * 1000 };
	if (input.lyricsLrc) finalizeBody.lyricsLrc = input.lyricsLrc;
	if (input.trackNumber) finalizeBody.trackNumber = input.trackNumber;
	if (input.genre) finalizeBody.genre = input.genre;
	if (input.year) finalizeBody.year = input.year;
	const finalize = await api.post(apiUrl(`/api/tracks/${pending.id}/finalize`), { data: finalizeBody });
	expect(finalize.status(), await finalize.text()).toBe(200);
	return await finalize.json() as Track;
}

export async function uploadTracks(api: APIRequestContext, inputs: Parameters<typeof uploadTrack>[1][]) {
	const tracks = [];
	for (const input of inputs) tracks.push(await uploadTrack(api, input));
	return tracks;
}

export async function deleteTrack(api: APIRequestContext, trackId: string) {
	const response = await api.delete(apiUrl(`/api/tracks/${trackId}`));
	expect([204, 404]).toContain(response.status());
}
