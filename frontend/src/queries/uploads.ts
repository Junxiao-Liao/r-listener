import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, parseApiResponse, type TrackDto } from '../api/client';

export type UploadTrackInput = {
	file: File;
	cover?: File | undefined;
	title?: string | undefined;
	artistNames?: string[] | undefined;
	album?: string | undefined;
	durationMs?: number | undefined;
	trackNumber?: number | undefined;
	genre?: string | undefined;
	year?: number | undefined;
};

async function uploadTrack(input: UploadTrackInput): Promise<TrackDto> {
	const track = await api.tracks
		.$post({
			form: {
				file: input.file,
				cover: input.cover,
				title: input.title,
				artistNames: input.artistNames,
				album: input.album
			}
		})
		.then((response) => parseApiResponse<TrackDto>(response));

	if (input.durationMs !== undefined || input.trackNumber !== undefined || input.genre !== undefined || input.year !== undefined) {
		return api.tracks[':id'].finalize
			.$post({
				param: { id: track.id },
				json: {
					durationMs: input.durationMs ?? 1,
					trackNumber: input.trackNumber,
					genre: input.genre,
					year: input.year
				}
			})
			.then((response) => parseApiResponse<TrackDto>(response));
	}
	return track;
}

export function useUploadTrackMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: uploadTrack,
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ['tracks'] });
			void queryClient.invalidateQueries({ queryKey: ['home'] });
			void queryClient.invalidateQueries({ queryKey: ['search'] });
		}
	});
}
