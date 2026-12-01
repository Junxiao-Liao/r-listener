import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import {
	AppBar,
	Avatar,
	BottomNavigation,
	BottomNavigationAction,
	Box,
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
	Tooltip,
	Typography,
	useMediaQuery
} from '@mui/material';
import { useColorScheme, useTheme } from '@mui/material/styles';
import { alphaCss } from '../theme/color-mix';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import LibraryMusicRoundedIcon from '@mui/icons-material/LibraryMusicRounded';
import QueueMusicRoundedIcon from '@mui/icons-material/QueueMusicRounded';
import PeopleAltRoundedIcon from '@mui/icons-material/PeopleAltRounded';
import UploadRoundedIcon from '@mui/icons-material/UploadRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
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

const browseNavItems = [
	{ to: '/', labelKey: 'nav_home', icon: HomeRoundedIcon },
	{ to: '/search', labelKey: 'search_title', icon: SearchRoundedIcon },
	{ to: '/library', labelKey: 'nav_library', icon: LibraryMusicRoundedIcon },
	{ to: '/playlists', labelKey: 'nav_playlists', icon: QueueMusicRoundedIcon },
	{ to: '/artists', labelKey: 'nav_artists', icon: PeopleAltRoundedIcon }
] as const;

const uploadNavItem = { to: '/upload', labelKey: 'nav_upload', icon: UploadRoundedIcon } as const;

function activeNavPath(pathname: string, items: readonly { to: string }[]) {
	return items.find((item) => pathname === item.to || (item.to !== '/' && pathname.startsWith(`${item.to}/`)))?.to ?? false;
}

export function AppShell() {
	useServerQueueBootstrap();
	useEdgeSwipeBack();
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
				<Box
					component="nav"
					aria-label={t('bottom_nav_aria_label')}
					sx={(currentTheme) => ({
						width: 96,
						flexShrink: 0,
						borderRight: 1,
						borderColor: 'divider',
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						px: 1,
						py: 2,
						pt: 'calc(16px + var(--rl-safe-top))',
						pb: 'calc(16px + var(--rl-safe-bottom))',
						gap: 0.75,
						position: 'sticky',
						top: 0,
						height: '100dvh',
						background: `linear-gradient(180deg, ${alphaCss(currentTheme.vars.palette.background.paper, 0.64)}, ${alphaCss(currentTheme.vars.palette.background.default, 0.2)})`
					})}
				>
					<Box component={NavLink} to="/" sx={{ color: 'primary.main', mb: 2, display: 'grid', placeItems: 'center', width: 52, height: 52, borderRadius: '16px' }}>
						<BrandMark color="inherit" sx={{ fontSize: 40 }} />
					</Box>
					{desktopNavItems.map((item) => {
						const Icon = item.icon;
						return (
							<Tooltip key={item.to} title={t(item.labelKey)} placement="right">
								<NavLink to={item.to} end={item.to === '/'} style={{ textDecoration: 'none', color: 'inherit', width: '100%' }}>
									{({ isActive }) => (
										<Box
											sx={{
												width: '100%',
												minHeight: 62,
												display: 'flex',
												flexDirection: 'column',
												alignItems: 'center',
												justifyContent: 'center',
												gap: 0.35,
												borderRadius: '16px',
												color: isActive ? 'primary.main' : 'text.secondary',
												transition: 'background-color 160ms ease, color 160ms ease, transform 160ms ease',
												'&:hover': { bgcolor: 'action.hover', color: isActive ? 'primary.main' : 'text.primary' },
												'&:active': { transform: 'scale(0.97)' }
											}}
										>
											<Box
												sx={{
													width: 46,
													height: 30,
													display: 'grid',
													placeItems: 'center',
													borderRadius: 999,
													bgcolor: isActive ? 'action.selected' : 'transparent'
												}}
											>
												<Icon sx={{ fontSize: 23 }} />
											</Box>
											<Typography variant="caption" sx={{ fontSize: '0.68rem', fontWeight: isActive ? 760 : 560, lineHeight: 1 }} noWrap>
												{t(item.labelKey)}
											</Typography>
										</Box>
									)}
								</NavLink>
							</Tooltip>
						);
					})}
					<Box sx={{ flex: 1 }} />
					<Tooltip title={t('nav_settings')} placement="right">
						<NavLink to="/settings" style={{ textDecoration: 'none', color: 'inherit' }}>
							{({ isActive }) => (
								<Box sx={{ width: 52, height: 52, display: 'grid', placeItems: 'center', borderRadius: '16px', color: isActive ? 'primary.main' : 'text.secondary', bgcolor: isActive ? 'action.selected' : 'transparent' }}>
									<SettingsRoundedIcon />
								</Box>
							)}
						</NavLink>
					</Tooltip>
				</Box>
			) : null}

			<Box
				sx={(currentTheme) => ({
					flex: 1,
					minWidth: 0,
					pb: {
						xs: playbackActive ? 'calc(164px + var(--rl-safe-bottom))' : 'calc(86px + var(--rl-safe-bottom))',
						md: playbackActive ? 15 : 5
					},
					background: `radial-gradient(circle at 82% -8%, ${alphaCss(currentTheme.vars.palette.primary.main, 0.1)} 0, transparent 34rem), radial-gradient(circle at -12% 22%, ${alphaCss(currentTheme.vars.palette.secondary.main, 0.075)} 0, transparent 30rem)`
				})}
			>
				<AppBar
					position="sticky"
					color="transparent"
					elevation={0}
					sx={(currentTheme) => ({
						pt: 'var(--rl-safe-top)',
						pl: 'var(--rl-safe-left)',
						pr: 'var(--rl-safe-right)',
						backdropFilter: 'blur(22px) saturate(1.2)',
						WebkitBackdropFilter: 'blur(22px) saturate(1.2)',
						bgcolor: alphaCss(currentTheme.vars.palette.background.default, 0.76),
						borderBottom: 1,
						borderColor: alphaCss(currentTheme.vars.palette.divider, 0.72),
						zIndex: currentTheme.zIndex.appBar
					})}
				>
					<Toolbar sx={{ gap: 1, minHeight: 64, px: { xs: 1.5, sm: 2.5 } }}>
						{!desktop ? (
							<Box component={NavLink} to="/" sx={{ display: 'grid', placeItems: 'center', color: 'primary.main', width: 44, height: 44, borderRadius: 3 }}>
								<BrandMark color="inherit" sx={{ fontSize: 34 }} />
							</Box>
						) : null}
						<Box sx={{ flex: 1, minWidth: 0 }}>
							<Typography variant="h6" noWrap sx={{ letterSpacing: '-0.025em' }}>{activeTenant?.tenantName ?? t('app_name')}</Typography>
						</Box>
						<IconButton onClick={(event) => setMenuAnchor(event.currentTarget)} aria-label="Account" sx={{ width: 44, height: 44 }}>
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
					sx={(currentTheme) => ({
						position: 'fixed',
						bottom: 0,
						left: 0,
						right: 0,
						height: 'calc(64px + var(--rl-safe-bottom))',
						pb: 'var(--rl-safe-bottom)',
						pl: 'var(--rl-safe-left)',
						pr: 'var(--rl-safe-right)',
						boxSizing: 'border-box',
						borderTop: 1,
						borderColor: alphaCss(currentTheme.vars.palette.divider, 0.78),
						zIndex: 30
					})}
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
								<ListItemText primary={tenant.tenantName} secondary={tenant.role} />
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
