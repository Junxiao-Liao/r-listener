import { NavLink, useLocation } from 'react-router';
import { Box, Divider, Typography } from '@mui/material';
import AdminPanelSettingsRoundedIcon from '@mui/icons-material/AdminPanelSettingsRounded';
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';
import type { SvgIconComponent } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { BrandMark } from '../brand/BrandMark';
import type { TenantMembershipDto } from '../api/client';
import { activeNavPath } from './navigation';
import { TenantSwitcherButton } from './TenantSwitcherButton';

type SidebarNavItem = {
	to: string;
	labelKey: string;
	icon: SvgIconComponent;
};

function SidebarNavButton({ item, active }: { item: SidebarNavItem; active: boolean }) {
	const { t } = useTranslation();
	const Icon = item.icon;
	return (
		<NavLink to={item.to} end={item.to === '/'} style={{ textDecoration: 'none', color: 'inherit' }}>
			{({ isActive }) => {
				const selected = active || isActive;
				return (
					<Box
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: 1.25,
							minHeight: 42,
							px: 1.25,
							borderRadius: '12px',
							color: selected ? 'text.primary' : 'text.secondary',
							bgcolor: selected ? 'action.selected' : 'transparent',
							fontWeight: selected ? 760 : 590,
							transition: 'background-color 140ms ease, color 140ms ease, transform 140ms ease',
							'&:hover': { bgcolor: selected ? 'action.selected' : 'action.hover', color: 'text.primary' },
							'&:active': { transform: 'scale(0.99)' }
						}}
					>
						<Icon sx={{ fontSize: 21, color: selected ? 'var(--rl-accent)' : 'inherit' }} />
						<Typography variant="body2" sx={{ fontWeight: 'inherit' }} noWrap>{t(item.labelKey)}</Typography>
					</Box>
				);
			}}
		</NavLink>
	);
}

export function DesktopSidebar({
	items,
	activeTenant,
	isAdmin,
	onTenantSwitch
}: {
	items: readonly SidebarNavItem[];
	activeTenant: TenantMembershipDto | undefined;
	isAdmin: boolean;
	onTenantSwitch: () => void;
}) {
	const { t } = useTranslation();
	const location = useLocation();
	const activePath = activeNavPath(location.pathname, items);
	const adminItem = { to: '/admin', labelKey: 'admin_dashboard_title', icon: AdminPanelSettingsRoundedIcon } satisfies SidebarNavItem;
	const settingsItem = { to: '/settings', labelKey: 'nav_settings', icon: SettingsRoundedIcon } satisfies SidebarNavItem;

	return (
		<Box
			component="nav"
			aria-label={t('bottom_nav_aria_label')}
			sx={{
				width: 'var(--rl-sidebar-width)',
				flexShrink: 0,
				borderRight: '1px solid var(--rl-hairline)',
				display: 'flex',
				flexDirection: 'column',
				px: 1.5,
				py: 2,
				pt: 'calc(16px + var(--rl-safe-top))',
				pb: 'calc(16px + var(--rl-safe-bottom))',
				position: 'sticky',
				top: 0,
				height: '100dvh',
				bgcolor: 'var(--rl-surface-nav)',
				overflowY: 'auto'
			}}
		>
			<Box component={NavLink} to="/" sx={{ display: 'flex', alignItems: 'center', gap: 1.1, color: 'text.primary', textDecoration: 'none', px: 0.75, mb: 1.5 }}>
				<Box component="span" sx={{ display: 'inline-flex', color: 'var(--rl-accent)' }}>
					<BrandMark color="inherit" sx={{ fontSize: 34 }} />
				</Box>
				<Typography sx={{ fontWeight: 800, letterSpacing: '-0.035em', fontSize: '1.05rem' }}>{t('signin_title')}</Typography>
			</Box>
			<TenantSwitcherButton tenant={activeTenant} onClick={onTenantSwitch} />
			<Box sx={{ display: 'grid', gap: 0.25, mt: 2 }}>
				{items.map((item) => (
					<SidebarNavButton key={item.to} item={item} active={activePath === item.to} />
				))}
			</Box>
			<Box sx={{ flex: 1 }} />
			{isAdmin ? (
				<>
					<Divider sx={{ my: 1.5, borderColor: 'var(--rl-hairline)' }} />
					<SidebarNavButton item={adminItem} active={location.pathname.startsWith('/admin')} />
				</>
			) : null}
			<Box sx={{ mt: isAdmin ? 0.25 : 0 }}>
				<SidebarNavButton item={settingsItem} active={location.pathname.startsWith('/settings')} />
			</Box>
		</Box>
	);
}
