import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, parseApiResponse, type PreferencesDto, type SessionDto } from '../api/client';
import { sessionKeys } from './session';

export type PreferencesPatch = Partial<Pick<PreferencesDto, 'language' | 'theme' | 'autoPlayNext' | 'showMiniPlayer' | 'preferSyncedLyrics' | 'defaultLibrarySort'>>;

export function useUpdatePreferencesMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: PreferencesPatch) =>
			api.me.preferences.$patch({ json: input }).then((response) => parseApiResponse<PreferencesDto>(response)),
		onSuccess: (preferences) => {
			queryClient.setQueryData<SessionDto | undefined>(sessionKeys.session, (session) =>
				session ? { ...session, preferences } : session
			);
		}
	});
}
