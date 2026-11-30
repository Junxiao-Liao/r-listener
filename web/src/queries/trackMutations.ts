import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, parseApiResponse, type TrackDto } from '../api/client';

export type UpdateTrackInput = {
	title?: string;
	artistNames?: string[];
	album?: string | null;
	trackNumber?: number | null;
	genre?: string | null;
	year?: number | null;
	durationMs?: number | null;
};

function useTrackInvalidation() {
	const queryClient = useQueryClient();
	return () => {
		void queryClient.invalidateQueries({ queryKey: ['tracks'] });
		void queryClient.invalidateQueries({ queryKey: ['artists'] });
		void queryClient.invalidateQueries({ queryKey: ['home'] });
		void queryClient.invalidateQueries({ queryKey: ['search'] });
		void queryClient.invalidateQueries({ queryKey: ['playlists'] });
	};
}

export function useUpdateTrackMutation(id: string) {
	const invalidate = useTrackInvalidation();
	return useMutation({
		mutationFn: (input: UpdateTrackInput) =>
			api.tracks[':id'].$patch({ param: { id }, json: input }).then((response) => parseApiResponse<TrackDto>(response)),
		onSuccess: invalidate
	});
}

export function useDeleteTrackMutation(id: string) {
	const invalidate = useTrackInvalidation();
	return useMutation({
		mutationFn: () => api.tracks[':id'].$delete({ param: { id } }).then((response) => parseApiResponse<undefined>(response)),
		onSuccess: invalidate
	});
}

export function useSetLyricsMutation(id: string) {
	const invalidate = useTrackInvalidation();
	return useMutation({
		mutationFn: (lyricsLrc: string) =>
			api.tracks[':id'].lyrics.$put({ param: { id }, json: { lyricsLrc } }).then((response) => parseApiResponse<TrackDto>(response)),
		onSuccess: invalidate
	});
}

export function useClearLyricsMutation(id: string) {
	const invalidate = useTrackInvalidation();
	return useMutation({
		mutationFn: () => api.tracks[':id'].lyrics.$delete({ param: { id } }).then((response) => parseApiResponse<undefined>(response)),
		onSuccess: invalidate
	});
}
