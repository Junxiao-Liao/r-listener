import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { api, parseApiResponse, type TrackDto, type TrackListPage } from '../api/client';

export const trackKeys = {
	all: ['tracks'] as const,
	list: (input: { q: string; sort: string }) => ['tracks', input] as const,
	detail: (trackId: string) => ['tracks', 'detail', trackId] as const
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

export function useTracksInfiniteQuery(input: { q: string; sort: TrackSort; limit?: number }) {
	const limit = input.limit ?? 50;
	return useInfiniteQuery({
		queryKey: trackKeys.list({ q: input.q, sort: input.sort }),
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
		getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined
	});
}

export function useTrackQuery(trackId: string) {
	return useQuery({
		queryKey: trackKeys.detail(trackId),
		queryFn: () => api.tracks[':id'].$get({ param: { id: trackId } }).then((response) => parseApiResponse<TrackDto>(response))
	});
}
