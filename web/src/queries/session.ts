import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, parseApiResponse, type SessionDto } from '../api/client';

export const sessionKeys = {
	session: ['session'] as const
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
		onSuccess: () => {
			queryClient.clear();
		}
	});
}

export function useSwitchTenantMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (tenantId: string) =>
			parseApiResponse(
				await api.auth['switch-tenant'].$post({
					json: { tenantId }
				})
			),
		onSuccess: async () => {
			await queryClient.invalidateQueries();
		}
	});
}
