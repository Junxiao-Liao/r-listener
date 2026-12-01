import { Box, ButtonBase, Chip, Typography } from '@mui/material';
import WorkspacesRoundedIcon from '@mui/icons-material/WorkspacesRounded';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import { useTranslation } from 'react-i18next';
import type { TenantMembershipDto } from '../api/client';

export function TenantSwitcherButton({ tenant, onClick }: { tenant: TenantMembershipDto | undefined; onClick: () => void }) {
	const { t } = useTranslation();
	const roleKey = tenant ? `tenants_role_${tenant.role}` : null;

	return (
		<ButtonBase
			onClick={onClick}
			sx={{
				width: '100%',
				display: 'flex',
				alignItems: 'center',
				gap: 1.25,
				minWidth: 0,
				px: 1.25,
				py: 1,
				borderRadius: '14px',
				border: '1px solid var(--rl-hairline)',
				bgcolor: 'color-mix(in srgb, var(--rl-surface-elevated) 72%, transparent)',
				textAlign: 'left',
				transition: 'background-color 140ms ease, border-color 140ms ease',
				'&:hover': { bgcolor: 'action.hover', borderColor: 'var(--rl-hairline-strong)' }
			}}
		>
			<Box sx={{ width: 34, height: 34, borderRadius: '10px', display: 'grid', placeItems: 'center', flexShrink: 0, bgcolor: 'action.selected', color: 'primary.main' }}>
				<WorkspacesRoundedIcon sx={{ fontSize: 20 }} />
			</Box>
			<Box sx={{ flex: 1, minWidth: 0 }}>
				<Typography variant="body2" noWrap sx={{ fontWeight: 740, lineHeight: 1.25 }}>{tenant?.tenantName ?? t('app_name')}</Typography>
				{tenant && roleKey ? (
					<Chip
						size="small"
						label={t(roleKey)}
						sx={{ mt: 0.35, height: 20, borderRadius: '6px', fontSize: '0.64rem', fontWeight: 760, bgcolor: 'action.selected', color: 'text.secondary' }}
					/>
				) : null}
			</Box>
			<KeyboardArrowDownRoundedIcon color="disabled" sx={{ flexShrink: 0 }} />
		</ButtonBase>
	);
}
