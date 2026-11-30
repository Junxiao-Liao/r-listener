import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { InferResponseType } from 'hono/client';
import { api, parseApiResponse } from '../api/client';

export type AdminUsersPage = InferResponseType<typeof api.admin.users.$get, 200>;
export type AdminTenantsPage = InferResponseType<typeof api.admin.tenants.$get, 200>;
export type AdminTracksPage = InferResponseType<typeof api.admin.tracks.$get, 200>;

export function useAdminUsersQuery(q: string) {
	return useInfiniteQuery({
		queryKey: ['admin-users', q] as const,
		queryFn: ({ pageParam }) =>
			api.admin.users.$get({ query: { q: q || undefined, cursor: pageParam, limit: '50', includeInactive: 'true' } }).then((response) => parseApiResponse<AdminUsersPage>(response)),
		initialPageParam: undefined as string | undefined,
		getNextPageParam: (page) => page.nextCursor ?? undefined
	});
}

export function useAdminTenantsQuery(q: string) {
	return useInfiniteQuery({
		queryKey: ['admin-tenants', q] as const,
		queryFn: ({ pageParam }) =>
			api.admin.tenants.$get({ query: { q: q || undefined, cursor: pageParam, limit: '50' } }).then((response) => parseApiResponse<AdminTenantsPage>(response)),
		initialPageParam: undefined as string | undefined,
		getNextPageParam: (page) => page.nextCursor ?? undefined
	});
}

export function useAdminTracksQuery(q: string) {
	return useInfiniteQuery({
		queryKey: ['admin-tracks', q] as const,
		queryFn: ({ pageParam }) =>
			api.admin.tracks.$get({ query: { q: q || undefined, cursor: pageParam, limit: '50' } }).then((response) => parseApiResponse<AdminTracksPage>(response)),
		initialPageParam: undefined as string | undefined,
		getNextPageParam: (page) => page.nextCursor ?? undefined
	});
}

function useAdminInvalidation() {
	const queryClient = useQueryClient();
	return () => {
		void queryClient.invalidateQueries({ queryKey: ['admin-users'] });
		void queryClient.invalidateQueries({ queryKey: ['admin-tenants'] });
		void queryClient.invalidateQueries({ queryKey: ['admin-tracks'] });
	};
}

export function useAdminCreateUserMutation() {
	const invalidate = useAdminInvalidation();
	return useMutation({
		mutationFn: (input: { username: string; password: string; isAdmin: boolean }) =>
			api.admin.users.$post({ json: input }).then((response) => parseApiResponse(response)),
		onSuccess: invalidate
	});
}

export function useAdminUpdateUserMutation() {
	const invalidate = useAdminInvalidation();
	return useMutation({
		mutationFn: (input: { id: string; username?: string; isAdmin?: boolean; isActive?: boolean }) => {
			const { id, ...json } = input;
			return api.admin.users[':id'].$patch({ param: { id }, json }).then((response) => parseApiResponse(response));
		},
		onSuccess: invalidate
	});
}

export function useAdminDeleteUserMutation() {
	const invalidate = useAdminInvalidation();
	return useMutation({
		mutationFn: (id: string) => api.admin.users[':id'].$delete({ param: { id } }).then((response) => parseApiResponse(response)),
		onSuccess: invalidate
	});
}

export function useAdminResetPasswordMutation() {
	return useMutation({
		mutationFn: (input: { id: string; newPassword: string }) =>
			api.admin.users[':id']['reset-password'].$post({ param: { id: input.id }, json: { newPassword: input.newPassword } }).then((response) => parseApiResponse(response))
	});
}

export function useAdminCreateTenantMutation() {
	const invalidate = useAdminInvalidation();
	return useMutation({
		mutationFn: (input: { name: string; ownerUserId: string }) =>
			api.admin.tenants.$post({ json: input }).then((response) => parseApiResponse(response)),
		onSuccess: invalidate
	});
}

export function useAdminUpdateTenantMutation() {
	const invalidate = useAdminInvalidation();
	return useMutation({
		mutationFn: (input: { id: string; name: string }) =>
			api.admin.tenants[':id'].$patch({ param: { id: input.id }, json: { name: input.name } }).then((response) => parseApiResponse(response)),
		onSuccess: invalidate
	});
}

export function useAdminDeleteTenantMutation() {
	const invalidate = useAdminInvalidation();
	return useMutation({
		mutationFn: (id: string) => api.admin.tenants[':id'].$delete({ param: { id } }).then((response) => parseApiResponse(response)),
		onSuccess: invalidate
	});
}

export function useAdminBulkDeleteTracksMutation() {
	const invalidate = useAdminInvalidation();
	return useMutation({
		mutationFn: (trackIds: string[]) =>
			api.admin.tracks['bulk-delete'].$post({ json: { trackIds } }).then((response) => parseApiResponse(response)),
		onSuccess: invalidate
	});
}
