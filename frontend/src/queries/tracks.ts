import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { api, parseApiResponse, type TrackDto, type TrackListPage } from '../api/client';
import { useSessionQuery } from './session';

export const trackKeys = {
	all: ['tracks'] as const,
	list: (input: { tenantId: string; q: string; sort: string; limit: number }) => ['tracks', 'tenant', input.tenantId, 'list', input] as const,
	detail: (tenantId: string, trackId: string) => ['tracks', 'tenant', tenantId, 'detail', trackId] as const
};

export type TrackSort =
	| 'createdAt:asc'
	| 'createdAt:desc'
	| 'title:asc'
	| 'title:desc'
	| 'album:asc'
	| 'album:desc'
	| 'durationMs:asc'
	| 'durationMs:desc';

export function useTracksInfiniteQuery(input: { q: string; sort: TrackSort; limit?: number; persistent?: boolean }) {
	const limit = input.limit ?? 100;
	const session = useSessionQuery();
	const tenantId = session.data?.activeTenantId ?? 'none';
	return useInfiniteQuery({
		queryKey: trackKeys.list({ tenantId, q: input.q, sort: input.sort, limit }),
		queryFn: async ({ pageParam }) =>
			parseApiResponse<TrackListPage>(
				await api.tracks.$get({
					query: {
						q: input.q || undefined,
						sort: input.sort,
						limit: String(limit),
						cursor: pageParam
					}
				})
			),
		initialPageParam: undefined as string | undefined,
		getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
		enabled: Boolean(session.data?.activeTenantId),
		staleTime: input.persistent ? 0 : 20_000,
		networkMode: 'offlineFirst',
		meta: input.persistent ? { persist: 'library' } : undefined
	});
}

export function useTrackQuery(trackId: string, enabled = true) {
	const session = useSessionQuery();
	const tenantId = session.data?.activeTenantId ?? 'none';
	return useQuery({
		queryKey: trackKeys.detail(tenantId, trackId),
		queryFn: () => api.tracks[':id'].$get({ param: { id: trackId } }).then((response) => parseApiResponse<TrackDto>(response)),
		enabled: enabled && Boolean(session.data?.activeTenantId)
	});
}
