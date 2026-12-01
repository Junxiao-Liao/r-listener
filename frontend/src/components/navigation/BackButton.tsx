import { Button } from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import { useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';

export function BackButton({ fallback, label }: { fallback: string; label?: string }) {
	const { t } = useTranslation();
	const location = useLocation();
	const navigate = useNavigate();

	return (
		<Button
			variant="text"
			startIcon={<ArrowBackRoundedIcon />}
			onClick={() => {
				if (location.key === 'default') navigate(fallback, { replace: true });
				else navigate(-1);
			}}
			sx={{
				alignSelf: 'flex-start',
				minHeight: 44,
				px: { xs: 1.25, sm: 2 },
				color: 'text.secondary',
				fontWeight: 750,
				'&:hover': { color: 'text.primary' }
			}}
		>
			{label ?? t('action_back')}
		</Button>
	);
}
