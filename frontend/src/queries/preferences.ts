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

export function useSignoutMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: () => api.auth.signout.$post().then((response) => parseApiResponse<undefined>(response)),
		onSuccess: () => {
			queryClient.clear();
		}
	});
}

export function useSwitchTenantMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (tenantId: string) =>
			api.auth['switch-tenant'].$post({ json: { tenantId } }).then((response) => parseApiResponse<SessionDto>(response)),
		onSuccess: (session) => {
			queryClient.setQueryData(sessionKeys.session, session);
			void queryClient.invalidateQueries();
		}
	});
}
