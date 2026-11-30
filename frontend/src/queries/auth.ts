import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, parseApiResponse, type SessionDto } from '../api/client';
import { sessionKeys } from './session';

type SigninInput = {
	username: string;
	password: string;
};

type ChangePasswordInput = {
	currentPassword: string;
	newPassword: string;
};

export function useSigninMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (input: SigninInput) =>
			parseApiResponse<SessionDto>(await api.auth.signin.$post({ json: input })),
		onSuccess: (session) => {
			queryClient.setQueryData(sessionKeys.session, session);
		}
	});
}

export function useDemoSigninMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async () => parseApiResponse<SessionDto>(await api.auth['demo-signin'].$post()),
		onSuccess: (session) => {
			queryClient.setQueryData(sessionKeys.session, session);
		}
	});
}

export function useChangePasswordMutation() {
	return useMutation({
		mutationFn: async (input: ChangePasswordInput) =>
			parseApiResponse<undefined>(await api.auth['change-password'].$post({ json: input }))
	});
}
