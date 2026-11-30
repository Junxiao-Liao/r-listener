import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, parseApiResponse, type PlaylistDetailDto, type PlaylistListResult, type PlaylistTrackDto, type PlaylistTracksResult } from '../api/client';

export const playlistKeys = {
	all: ['playlists'] as const,
	list: (q: string) => ['playlists', q] as const,
	detail: (id: string) => ['playlists', id] as const,
	tracks: (id: string) => ['playlists', id, 'tracks'] as const
};

export function usePlaylistsQuery(q: string) {
	return useQuery({
		queryKey: playlistKeys.list(q),
		queryFn: () => api.playlists.$get({ query: { q: q || undefined } }).then((response) => parseApiResponse<PlaylistListResult>(response))
	});
}

export function usePlaylistQuery(id: string) {
	return useQuery({
		queryKey: playlistKeys.detail(id),
		queryFn: () => api.playlists[':id'].$get({ param: { id } }).then((response) => parseApiResponse<PlaylistDetailDto>(response))
	});
}

export function usePlaylistTracksQuery(id: string) {
	return useQuery({
		queryKey: playlistKeys.tracks(id),
		queryFn: () =>
			api.playlists[':id'].tracks
				.$get({ param: { id }, query: { limit: '200' } })
				.then((response) => parseApiResponse<PlaylistTracksResult>(response))
	});
}

function usePlaylistInvalidation() {
	const queryClient = useQueryClient();
	return () => queryClient.invalidateQueries({ queryKey: playlistKeys.all });
}

export function useCreatePlaylistMutation() {
	const invalidate = usePlaylistInvalidation();
	return useMutation({
		mutationFn: (input: { name: string; description?: string | null }) =>
			api.playlists.$post({ json: input }).then((response) => parseApiResponse<PlaylistDetailDto>(response)),
		onSuccess: invalidate
	});
}

export function useUpdatePlaylistMutation(id: string) {
	const invalidate = usePlaylistInvalidation();
	return useMutation({
		mutationFn: (input: { name?: string; description?: string | null }) =>
			api.playlists[':id'].$patch({ param: { id }, json: input }).then((response) => parseApiResponse<PlaylistDetailDto>(response)),
		onSuccess: invalidate
	});
}

export function useDeletePlaylistMutation(id: string) {
	const invalidate = usePlaylistInvalidation();
	return useMutation({
		mutationFn: () => api.playlists[':id'].$delete({ param: { id } }).then((response) => parseApiResponse<undefined>(response)),
		onSuccess: invalidate
	});
}

export function useAddPlaylistTrackMutation(id: string) {
	const invalidate = usePlaylistInvalidation();
	return useMutation({
		mutationFn: (input: { trackId: string; position?: number | null }) =>
			api.playlists[':id'].tracks
				.$post({ param: { id }, json: input })
				.then((response) => parseApiResponse<PlaylistTrackDto>(response)),
		onSuccess: invalidate
	});
}

export function useMovePlaylistTrackMutation(id: string) {
	const invalidate = usePlaylistInvalidation();
	return useMutation({
		mutationFn: (input: { trackId: string; position: number }) =>
			api.playlists[':id'].tracks[':trackId']
				.$patch({ param: { id, trackId: input.trackId }, json: { position: input.position } })
				.then((response) => parseApiResponse<PlaylistTrackDto>(response)),
		onSuccess: invalidate
	});
}

export function useRemovePlaylistTrackMutation(id: string) {
	const invalidate = usePlaylistInvalidation();
	return useMutation({
		mutationFn: (trackId: string) =>
			api.playlists[':id'].tracks[':trackId']
				.$delete({ param: { id, trackId } })
				.then((response) => parseApiResponse<undefined>(response)),
		onSuccess: invalidate
	});
}
