import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import {
	AppBar,
	Avatar,
	BottomNavigation,
	BottomNavigationAction,
	Box,
	ButtonBase,
	Chip,
	Container,
	Dialog,
	DialogContent,
	DialogTitle,
	Divider,
	IconButton,
	List,
	ListItemButton,
	ListItemIcon,
	ListItemText,
	Menu,
	MenuItem,
	Toolbar,
	Typography,
	useMediaQuery
} from '@mui/material';
import { useColorScheme, useTheme } from '@mui/material/styles';
import { alphaCss } from '../theme/color-mix';
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';
import AdminPanelSettingsRoundedIcon from '@mui/icons-material/AdminPanelSettingsRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import WorkspacesRoundedIcon from '@mui/icons-material/WorkspacesRounded';
import { useTranslation } from 'react-i18next';
import { BrandMark } from '../brand/BrandMark';
import { useSessionQuery, useSignoutMutation, useSwitchTenantMutation } from '../queries/session';
import { TenantGate } from './TenantGate';
import { PlayerAudio } from '../components/player/PlayerAudio';
import { PlayerBar } from '../components/player/PlayerBar';
import { FullPlayer } from '../components/player/FullPlayer';
import { QueuePanel } from '../components/player/QueuePanel';
import { useServerQueueBootstrap } from '../queries/queue';
import { useEdgeSwipeBack } from '../hooks/useEdgeSwipeBack';
import { usePlayerStore } from '../stores/player/player-store';
import { setLanguage } from '../i18n';
import { activeNavPath, browseNavItems, uploadNavItem } from './navigation';
import { DesktopSidebar } from './DesktopSidebar';
import { usePlaybackAccent } from '../components/player/usePlaybackAccent';

export function AppShell() {
	useServerQueueBootstrap();
	useEdgeSwipeBack();
	usePlaybackAccent();
	const { t } = useTranslation();
	const theme = useTheme();
	const { setMode } = useColorScheme();
	const navigate = useNavigate();
	const location = useLocation();
	const desktop = useMediaQuery(theme.breakpoints.up('md'));
	const session = useSessionQuery();
	const signout = useSignoutMutation();
	const switchTenant = useSwitchTenantMutation();
	const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
	const [tenantsOpen, setTenantsOpen] = useState(false);
	const playbackActive = usePlayerStore((state) => state.currentItemId !== null);
	const activeTenant = session.data?.tenants.find((tenant) => tenant.tenantId === session.data.activeTenantId);
	const canEdit = Boolean(session.data?.user.isAdmin || activeTenant?.role === 'owner' || activeTenant?.role === 'member');
	const desktopNavItems = canEdit ? [...browseNavItems, uploadNavItem] : browseNavItems;
	const username = session.data?.user.username ?? '';
	const adminSurface = location.pathname.startsWith('/admin');
	const activeRoleKey = activeTenant ? `tenants_role_${activeTenant.role}` : null;

	useEffect(() => {
		const preferences = session.data?.preferences;
		if (!preferences) return;
		if (preferences.language === 'en' || preferences.language === 'zh') setLanguage(preferences.language);
		setMode(preferences.theme);
	}, [session.data?.preferences, setMode]);

	const requiresTenantChoice = session.data && !session.data.activeTenantId;

	async function handleSignout() {
		await signout.mutateAsync();
		navigate('/signin', { replace: true });
	}

	return (
		<Box sx={{ minHeight: '100dvh', display: 'flex', bgcolor: 'background.default' }}>
			<PlayerAudio />
			{desktop ? (
				<DesktopSidebar
					items={desktopNavItems}
					activeTenant={activeTenant}
					isAdmin={Boolean(session.data?.user.isAdmin)}
					onTenantSwitch={() => setTenantsOpen(true)}
				/>
			) : null}

			<Box
				component="main"
				data-surface={adminSurface ? 'admin' : 'ambient'}
				sx={{
					flex: 1,
					minWidth: 0,
					pb: {
						xs: playbackActive ? 'calc(164px + var(--rl-safe-bottom))' : 'calc(86px + var(--rl-safe-bottom))',
						md: playbackActive ? 15 : 5
					},
					background: adminSurface
						? 'none'
						: [
							'radial-gradient(circle at 82% -8%, color-mix(in srgb, var(--rl-accent) 13%, transparent) 0, transparent 34rem)',
							'radial-gradient(circle at -12% 22%, color-mix(in srgb, var(--rl-accent) 7%, transparent) 0, transparent 30rem)'
						].join(', ')
				}}
			>
				<AppBar
					position="sticky"
					color="transparent"
					elevation={0}
					sx={(currentTheme) => ({
						pt: 'var(--rl-safe-top)',
						pl: 'var(--rl-safe-left)',
						pr: 'var(--rl-safe-right)',
						backdropFilter: 'blur(22px) saturate(1.15)',
						WebkitBackdropFilter: 'blur(22px) saturate(1.15)',
						bgcolor: alphaCss(currentTheme.vars.palette.background.default, 0.78),
						borderBottom: '1px solid var(--rl-hairline)',
						zIndex: currentTheme.zIndex.appBar
					})}
				>
					<Toolbar sx={{ gap: 1, minHeight: 64, px: { xs: 1.5, sm: 2.5 } }}>
						{!desktop ? (
							<Box component={NavLink} to="/" sx={{ display: 'grid', placeItems: 'center', color: 'var(--rl-accent)', width: 40, height: 40, borderRadius: 2.5, flexShrink: 0 }}>
								<BrandMark color="inherit" sx={{ fontSize: 31 }} />
							</Box>
						) : null}
						{!desktop ? (
							<ButtonBase
								onClick={() => setTenantsOpen(true)}
								aria-label={t('settings_switch_workspace')}
								sx={{ flex: 1, minWidth: 0, justifyContent: 'flex-start', gap: 1, borderRadius: 2, px: 0.75, py: 0.55, textAlign: 'left' }}
							>
								<Typography variant="h6" noWrap sx={{ letterSpacing: '-0.025em', fontSize: { xs: '1rem', md: '1.12rem' } }}>
									{activeTenant?.tenantName ?? t('app_name')}
								</Typography>
								{activeTenant && activeRoleKey ? (
									<Chip
										size="small"
										label={t(activeRoleKey)}
										sx={{ height: 21, borderRadius: '7px', fontSize: '0.66rem', fontWeight: 760, bgcolor: 'action.selected', color: 'text.secondary', flexShrink: 0 }}
									/>
								) : null}
							</ButtonBase>
						) : <Box sx={{ flex: 1 }} />}
						<IconButton onClick={(event) => setMenuAnchor(event.currentTarget)} aria-label="Account" sx={{ width: 44, height: 44, flexShrink: 0 }}>
							<Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main', color: 'primary.contrastText', fontSize: 15, fontWeight: 800 }}>
								{username.slice(0, 1).toUpperCase()}
							</Avatar>
						</IconButton>
					</Toolbar>
				</AppBar>

				{requiresTenantChoice ? (
					<TenantGate />
				) : (
					<Container maxWidth="xl" sx={{ px: { xs: 2, md: 4 }, py: { xs: 2.25, md: 4 } }}>
						<Outlet />
					</Container>
				)}
			</Box>

			{!desktop ? (
				<BottomNavigation
					component="nav"
					aria-label={t('bottom_nav_aria_label')}
					showLabels
					sx={{
						position: 'fixed',
						bottom: 0,
						left: 0,
						right: 0,
						height: 'calc(64px + var(--rl-safe-bottom))',
						pb: 'var(--rl-safe-bottom)',
						pl: 'var(--rl-safe-left)',
						pr: 'var(--rl-safe-right)',
						boxSizing: 'border-box',
						borderTop: '1px solid var(--rl-hairline)',
						zIndex: 30
					}}
					value={activeNavPath(location.pathname, browseNavItems)}
				>
					{browseNavItems.map((item) => {
						const Icon = item.icon;
						return (
							<BottomNavigationAction
								key={item.to}
								label={t(item.labelKey)}
								icon={<Icon />}
								component={NavLink}
								to={item.to}
								value={item.to}
							/>
						);
					})}
				</BottomNavigation>
			) : null}

			<Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
				<MenuItem
					onClick={() => {
						setMenuAnchor(null);
						setTenantsOpen(true);
					}}
				>
					<ListItemIcon><WorkspacesRoundedIcon fontSize="small" /></ListItemIcon>
					{t('settings_switch_workspace')}
				</MenuItem>
				<MenuItem component={NavLink} to="/settings" onClick={() => setMenuAnchor(null)}>
					<ListItemIcon><SettingsRoundedIcon fontSize="small" /></ListItemIcon>
					{t('nav_settings')}
				</MenuItem>
				{session.data?.user.isAdmin ? (
					<MenuItem component={NavLink} to="/admin" onClick={() => setMenuAnchor(null)}>
						<ListItemIcon><AdminPanelSettingsRoundedIcon fontSize="small" /></ListItemIcon>
						{t('admin_dashboard_title')}
					</MenuItem>
				) : null}
				<Divider />
				<MenuItem onClick={() => void handleSignout()} disabled={signout.isPending}>
					<ListItemIcon><LogoutRoundedIcon fontSize="small" /></ListItemIcon>
					{t('auth_sign_out')}
				</MenuItem>
			</Menu>

			<Dialog open={tenantsOpen} onClose={() => setTenantsOpen(false)} fullWidth maxWidth="xs">
				<DialogTitle>{t('tenants_title')}</DialogTitle>
				<DialogContent>
					<List disablePadding>
						{session.data?.tenants.map((tenant) => (
							<ListItemButton
								key={tenant.tenantId}
								selected={tenant.tenantId === session.data?.activeTenantId}
								disabled={switchTenant.isPending}
								onClick={() => {
									switchTenant.mutate(tenant.tenantId, { onSuccess: () => setTenantsOpen(false) });
								}}
							>
								<ListItemText primary={tenant.tenantName} secondary={t(`tenants_role_${tenant.role}`)} />
							</ListItemButton>
						))}
					</List>
				</DialogContent>
			</Dialog>
			<PlayerBar />
			<FullPlayer />
			<QueuePanel />
		</Box>
	);
}
