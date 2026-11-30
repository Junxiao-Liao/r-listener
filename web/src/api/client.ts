import { hc } from 'hono/client';
import type { InferResponseType } from 'hono/client';
import type { AppType } from '../../../backend/src/app';

export const api = hc<AppType>('/api');

export type ApiFieldErrors = Record<string, string>;

export class ApiError extends Error {
	readonly status: number;
	readonly code: string;
	readonly fields: ApiFieldErrors | undefined;

	constructor(input: { status: number; code: string; message: string; fields?: ApiFieldErrors | undefined }) {
		super(input.message);
		this.name = 'ApiError';
		this.status = input.status;
		this.code = input.code;
		this.fields = input.fields;
	}
}

export function isApiError(error: unknown): error is ApiError {
	return error instanceof ApiError;
}

export function isAuthError(error: unknown): boolean {
	return isApiError(error) && error.status === 401;
}

type ErrorPayload = {
	error?: {
		code?: unknown;
		message?: unknown;
		fields?: unknown;
	};
};

type ApiResponseLike = {
	ok: boolean;
	status: number;
	statusText: string;
	json(): Promise<unknown>;
};

export async function parseApiResponse<T>(response: ApiResponseLike): Promise<T> {
	if (response.status === 204) return undefined as T;

	let payload: unknown = null;
	try {
		payload = await response.json();
	} catch {
		payload = null;
	}

	if (!response.ok) {
		const errorPayload = payload as ErrorPayload | null;
		const fields =
			errorPayload?.error?.fields && typeof errorPayload.error.fields === 'object'
				? (errorPayload.error.fields as ApiFieldErrors)
				: undefined;
		throw new ApiError({
			status: response.status,
			code:
				typeof errorPayload?.error?.code === 'string'
					? errorPayload.error.code
					: 'request_failed',
			message:
				typeof errorPayload?.error?.message === 'string'
					? errorPayload.error.message
					: response.statusText || 'Request failed.',
			fields
		});
	}

	return payload as T;
}

export type SessionDto = InferResponseType<typeof api.auth.session.$get, 200>;
export type PreferencesDto = SessionDto['preferences'];
export type UserDto = SessionDto['user'];
export type TenantMembershipDto = SessionDto['tenants'][number];
export type TrackListPage = InferResponseType<typeof api.tracks.$get, 200>;
export type TrackDto = TrackListPage['items'][number];
export type ArtistListResult = InferResponseType<typeof api.artists.$get, 200>;
export type ArtistDto = ArtistListResult['items'][number];
export type ArtistAggregateDto = InferResponseType<(typeof api.artists)[':id']['$get'], 200>;
export type PlaylistListResult = InferResponseType<typeof api.playlists.$get, 200>;
export type PlaylistDto = PlaylistListResult['items'][number];
export type PlaylistDetailDto = InferResponseType<(typeof api.playlists)[':id']['$get'], 200>;
export type PlaylistTracksResult = InferResponseType<(typeof api.playlists)[':id']['tracks']['$get'], 200>;
export type PlaylistTrackDto = PlaylistTracksResult['items'][number];
export type QueueStateDto = InferResponseType<typeof api.queue.$get, 200>;
export type QueueItemDto = QueueStateDto['items'][number];
export type HomeDto = InferResponseType<typeof api.home.$get, 200>;
export type SearchResultsDto = InferResponseType<typeof api.search.$get, 200>;
export type RecentTracksPage = InferResponseType<(typeof api.me)['recent-tracks']['$get'], 200>;
