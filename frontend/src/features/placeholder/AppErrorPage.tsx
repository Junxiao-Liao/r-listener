import { Link as RouterLink, useRouteError } from 'react-router';
import { Box, Button, Card, Stack, Typography } from '@mui/material';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import { useTranslation } from 'react-i18next';
import { BrandMark } from '../../brand/BrandMark';

export function AppErrorPage() {
	const { t } = useTranslation();
	const error = useRouteError();
	const message = error instanceof Error ? error.message : t('app_error_description');
	return (
		<Box sx={{ minHeight: '70dvh', display: 'grid', placeItems: 'center', p: 2 }}>
			<Card sx={{ width: 'min(520px, 100%)', p: 4 }}>
				<Stack spacing={2.5} sx={{ alignItems: 'center', textAlign: 'center' }}>
					<BrandMark color="primary" sx={{ fontSize: 48 }} />
					<ErrorOutlineRoundedIcon color="error" sx={{ fontSize: 40 }} />
					<Typography variant="h4">{t('app_error_title')}</Typography>
					<Typography color="text.secondary">{message}</Typography>
					<Button component={RouterLink} to="/" variant="contained">{t('app_error_home')}</Button>
				</Stack>
			</Card>
		</Box>
	);
}

export function NotFoundPage() {
	const { t } = useTranslation();
	return (
		<Box sx={{ minHeight: '55dvh', display: 'grid', placeItems: 'center', textAlign: 'center' }}>
			<Stack spacing={2} sx={{ alignItems: 'center' }}>
				<Typography variant="h4">{t('not_found_title')}</Typography>
				<Typography color="text.secondary">{t('not_found_description')}</Typography>
				<Button component={RouterLink} to="/" variant="contained">{t('app_error_home')}</Button>
			</Stack>
		</Box>
	);
}
