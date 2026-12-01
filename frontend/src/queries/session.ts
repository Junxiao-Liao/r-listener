import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, parseApiResponse, type SessionDto } from '../api/client';
import { clearPersistedQueryCache } from './query-client';
import { clearSessionSnapshot, sessionQueryKey } from './session-snapshot';

export const sessionKeys = {
	session: [sessionQueryKey] as const
};

export function fetchSession() {
	return api.auth.session.$get().then((response) => parseApiResponse<SessionDto>(response));
}

export function useSessionQuery() {
	return useQuery({
		queryKey: sessionKeys.session,
		queryFn: fetchSession,
		staleTime: 60_000,
		retry: false
	});
}

export function useSignoutMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async () => parseApiResponse<undefined>(await api.auth.signout.$post()),
		onSuccess: async () => {
			queryClient.clear();
			clearSessionSnapshot();
			await clearPersistedQueryCache();
		}
	});
}

export function useSwitchTenantMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (tenantId: string) =>
			parseApiResponse<SessionDto>(
				await api.auth['switch-tenant'].$post({
					json: { tenantId }
				})
			),
		onMutate: async () => {
			await queryClient.cancelQueries();
		},
		onSuccess: (session) => {
			queryClient.setQueryData(sessionKeys.session, session);
			void queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] !== sessionKeys.session[0] });
		}
	});
}
