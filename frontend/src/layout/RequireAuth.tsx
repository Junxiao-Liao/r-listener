import type { PropsWithChildren } from 'react';
import { Navigate, useLocation } from 'react-router';
import { Alert, Box, CircularProgress } from '@mui/material';
import { isAuthError } from '../api/client';
import { useSessionQuery } from '../queries/session';

export function RequireAuth({ children }: PropsWithChildren) {
	const location = useLocation();
	const session = useSessionQuery();

	if (session.isPending) {
		return (
			<Box sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center' }}>
				<CircularProgress aria-label="Loading session" />
			</Box>
		);
	}

	if (session.data && (!session.isError || !isAuthError(session.error))) {
		return <>{children}</>;
	}

	if (session.isError) {
		if (isAuthError(session.error)) {
			return <Navigate to="/signin" replace state={{ from: location.pathname + location.search }} />;
		}
		return (
			<Box sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', p: 3 }}>
				<Alert severity="error">{session.error instanceof Error ? session.error.message : 'Unable to load session.'}</Alert>
			</Box>
		);
	}

	return null;
}
