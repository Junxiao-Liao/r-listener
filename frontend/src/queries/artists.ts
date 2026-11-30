import { useQuery } from '@tanstack/react-query';
import { api, parseApiResponse, type ArtistAggregateDto, type ArtistListResult, type TrackDto } from '../api/client';

export const artistKeys = {
	list: (q: string) => ['artists', q] as const,
	detail: (id: string) => ['artists', id] as const,
	tracks: (id: string) => ['artists', id, 'tracks'] as const
};

export function useArtistsQuery(q: string) {
	return useQuery({
		queryKey: artistKeys.list(q),
		queryFn: () =>
			api.artists
				.$get({ query: { q: q || undefined } })
				.then((response) => parseApiResponse<ArtistListResult>(response))
	});
}

export function useArtistQuery(id: string) {
	return useQuery({
		queryKey: artistKeys.detail(id),
		queryFn: () => api.artists[':id'].$get({ param: { id } }).then((response) => parseApiResponse<ArtistAggregateDto>(response))
	});
}

export function useArtistTracksQuery(id: string) {
	return useQuery({
		queryKey: artistKeys.tracks(id),
		queryFn: () =>
			api.artists[':id'].tracks
				.$get({ param: { id } })
				.then((response) => parseApiResponse<{ items: TrackDto[] }>(response))
	});
}
