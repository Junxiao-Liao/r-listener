import type { ReactNode } from 'react';
import { Alert, Box, Button, CircularProgress, Typography } from '@mui/material';

export type QueryStateProps<T> = {
	isPending: boolean;
	isError: boolean;
	error: unknown;
	data: T | undefined;
	loading?: ReactNode;
	empty?: boolean;
	emptyState?: ReactNode;
	onRetry?: (() => void) | undefined;
	children: (data: T) => ReactNode;
};

export function QueryState<T>(props: QueryStateProps<T>) {
	if (props.isPending) {
		return (
			props.loading ?? (
				<Box sx={{ display: 'grid', placeItems: 'center', py: 8 }}>
					<CircularProgress aria-label="Loading" />
				</Box>
			)
		);
	}

	if (props.isError) {
		return (
			<Alert
				severity="error"
				action={
					props.onRetry ? (
						<Button color="inherit" size="small" onClick={props.onRetry}>
							Retry
						</Button>
					) : undefined
				}
			>
				{props.error instanceof Error ? props.error.message : 'Something went wrong.'}
			</Alert>
		);
	}

	if (props.data === undefined) return null;
	if (props.empty) {
		return (
			props.emptyState ?? (
				<Box sx={{ py: 8, textAlign: 'center' }}>
					<Typography color="text.secondary">Nothing here yet.</Typography>
				</Box>
			)
		);
	}

	return <>{props.children(props.data)}</>;
}
