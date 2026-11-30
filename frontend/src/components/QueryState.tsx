import type { ReactNode } from 'react';
import { Alert, Box, Button, CircularProgress, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';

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
	const { t } = useTranslation();
	if (props.isPending) {
		return (
			props.loading ?? (
				<Box sx={{ display: 'grid', placeItems: 'center', py: 8 }}>
					<CircularProgress aria-label={t('state_loading')} />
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
							{t('state_retry')}
						</Button>
					) : undefined
				}
			>
				{props.error instanceof Error ? props.error.message : t('state_error')}
			</Alert>
		);
	}

	if (props.data === undefined) return null;
	if (props.empty) {
		return (
			props.emptyState ?? (
				<Box sx={{ py: 8, textAlign: 'center' }}>
					<Typography color="text.secondary">{t('state_empty')}</Typography>
				</Box>
			)
		);
	}

	return <>{props.children(props.data)}</>;
}
