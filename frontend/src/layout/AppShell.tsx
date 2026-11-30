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
import { setLanguage } from '../i18n';

const navItems = [
	{ to: '/', labelKey: 'nav_home', icon: HomeRoundedIcon },
	{ to: '/library', labelKey: 'nav_library', icon: LibraryMusicRoundedIcon },
	{ to: '/playlists', labelKey: 'nav_playlists', icon: QueueMusicRoundedIcon },
	{ to: '/artists', labelKey: 'nav_artists', icon: PeopleAltRoundedIcon },
	{ to: '/upload', labelKey: 'nav_upload', icon: UploadRoundedIcon }
] as const;

export function AppShell() {
	useServerQueueBootstrap();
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
	const activeTenant = session.data?.tenants.find((tenant) => tenant.tenantId === session.data.activeTenantId);
	const canEdit = Boolean(session.data?.user.isAdmin || activeTenant?.role === 'owner' || activeTenant?.role === 'member');
	const visibleNavItems = navItems.filter((item) => item.to !== '/upload' || canEdit);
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
		<Box sx={{ minHeight: '100dvh', display: 'flex' }}>
			<PlayerAudio />
			{desktop ? (
				<Box
					component="nav"
					sx={{
						width: 88,
						flexShrink: 0,
						borderRight: 1,
						borderColor: 'divider',
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						py: 2,
						gap: 1,
						position: 'sticky',
						top: 0,
						height: '100dvh'
					}}
				>
					<BrandMark color="primary" sx={{ fontSize: 42, mb: 2 }} />
					{visibleNavItems.map((item) => {
						const Icon = item.icon;
						return (
							<Tooltip key={item.to} title={t(item.labelKey)} placement="right">
								<IconButton
									component={NavLink}
									to={item.to}
									end={item.to === '/'}
									sx={{
										width: 56,
										height: 56,
										color: 'text.secondary',
										'&.active': { color: 'primary.main', bgcolor: 'action.selected' }
									}}
								>
									<Icon />
								</IconButton>
							</Tooltip>
						);
					})}
					<Box sx={{ flex: 1 }} />
					<Tooltip title={t('nav_settings')} placement="right">
						<IconButton component={NavLink} to="/settings" sx={{ color: 'text.secondary', '&.active': { color: 'primary.main' } }}>
							<SettingsRoundedIcon />
						</IconButton>
					</Tooltip>
				</Box>
			) : null}

			<Box sx={{ flex: 1, minWidth: 0, pb: { xs: 'calc(154px + env(safe-area-inset-bottom))', md: 10 } }}>
				<AppBar position="sticky" color="transparent" elevation={0} sx={{ backdropFilter: 'blur(16px)', borderBottom: 1, borderColor: 'divider' }}>
					<Toolbar sx={{ gap: 1 }}>
						{!desktop ? <BrandMark color="primary" sx={{ fontSize: 34 }} /> : null}
						<Box sx={{ flex: 1, minWidth: 0 }}>
							<Typography variant="h6" noWrap>{activeTenant?.tenantName ?? t('app_name')}</Typography>
						</Box>
						<IconButton component={NavLink} to="/search" aria-label={t('search_title')}>
							<SearchRoundedIcon />
						</IconButton>
						<IconButton onClick={(event) => setMenuAnchor(event.currentTarget)} aria-label="Account">
							<Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontSize: 15 }}>
								{username.slice(0, 1).toUpperCase()}
							</Avatar>
						</IconButton>
					</Toolbar>
				</AppBar>

				{requiresTenantChoice ? (
					<TenantGate />
				) : (
					<Container maxWidth="xl" sx={{ px: { xs: 2, md: 4 }, py: 3 }}>
						<Outlet />
					</Container>
				)}
			</Box>

			{!desktop ? (
				<BottomNavigation
					showLabels
					sx={{
						position: 'fixed',
						bottom: 0,
						left: 0,
						right: 0,
						height: 'calc(56px + env(safe-area-inset-bottom))',
						pb: 'env(safe-area-inset-bottom)',
						boxSizing: 'border-box',
						borderTop: 1,
						borderColor: 'divider',
						zIndex: 20
					}}
					value={visibleNavItems.findIndex((item) => location.pathname === item.to || (item.to !== '/' && location.pathname.startsWith(item.to)))}
				>
					{visibleNavItems.map((item) => {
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
