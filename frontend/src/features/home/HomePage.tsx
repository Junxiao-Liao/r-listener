import { Alert, Box, Button, Paper, Stack, Typography } from '@mui/material';
import LibraryMusicRoundedIcon from '@mui/icons-material/LibraryMusicRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import UploadRoundedIcon from '@mui/icons-material/UploadRounded';
import { alpha } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';
import { QueryState } from '../../components/QueryState';
import { CardRailSkeleton } from '../../components/skeletons';
import { formatDuration } from '../../components/player/format';
import { useHomeQuery } from '../../queries/home';
import { useSessionQuery } from '../../queries/session';
import { TrackRail } from './TrackRail';
import { PlaylistRail } from './PlaylistRail';

export function HomePage() {
	const { t } = useTranslation();
	const query = useHomeQuery(8);
	const session = useSessionQuery();
	const hour = new Date().getHours();
	const greetingKey = hour < 12 ? 'home_greeting_morning' : hour < 18 ? 'home_greeting_afternoon' : 'home_greeting_evening';
	const activeTenant = session.data?.tenants.find((tenant) => tenant.tenantId === session.data.activeTenantId);
	const canEdit = Boolean(session.data?.user.isAdmin || activeTenant?.role === 'owner' || activeTenant?.role === 'member');
	const empty = query.data
		? query.data.continueListening.length + query.data.recentlyPlayed.length + query.data.recentlyAdded.length + query.data.playlists.length === 0
		: false;

	return (
		<Stack spacing={{ xs: 3, md: 5 }}>
			<Paper
				elevation={0}
				sx={(theme) => ({
					position: 'relative',
					overflow: 'hidden',
					borderRadius: { xs: '28px', md: '36px' },
					p: { xs: 2.5, md: 4 },
					border: `1px solid ${alpha(theme.palette.divider, 0.7)}`,
					background: [
						`radial-gradient(circle at 92% 0%, ${alpha(theme.palette.secondary.main, theme.palette.mode === 'dark' ? 0.22 : 0.18)} 0%, transparent 34%)`,
						`radial-gradient(circle at 8% 100%, ${alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.26 : 0.17)} 0%, transparent 42%)`,
						`linear-gradient(135deg, ${alpha(theme.palette.background.paper, 0.95)}, ${alpha(theme.palette.background.paper, 0.72)})`
					].join(', ')
				})}
			>
				<Typography variant="overline" color="primary" sx={{ fontWeight: 800, letterSpacing: '0.11em' }}>
					{t(greetingKey)}{session.data?.user.username ? `, ${session.data.user.username}` : ''}
				</Typography>
				<Typography variant="h4" sx={{ mt: 0.5 }}>{t('nav_home')}</Typography>
				<Typography color="text.secondary" sx={{ mt: 1, maxWidth: 620 }}>
					{t('home_hero_subtitle')}
				</Typography>
				<Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mt: 2.5 }}>
					<Button component={RouterLink} to="/library" variant="contained" startIcon={<LibraryMusicRoundedIcon />}>
						{t('home_open_library')}
					</Button>
					<Button component={RouterLink} to="/search" variant="outlined" startIcon={<SearchRoundedIcon />}>
						{t('search_title')}
					</Button>
					{canEdit ? (
						<Button component={RouterLink} to="/upload" startIcon={<UploadRoundedIcon />}>
							{t('home_upload_shortcut')}
						</Button>
					) : null}
				</Stack>
			</Paper>
			<QueryState
				isPending={query.isPending}
				isError={query.isError}
				error={query.error}
				data={query.data}
				loading={<CardRailSkeleton cards={5} />}
				empty={empty}
				emptyState={
					<Alert severity="info" action={canEdit ? <Button component={RouterLink} to="/upload">Upload music</Button> : undefined}>
						Your listening surface appears here once your workspace has music.
					</Alert>
				}
				onRetry={() => void query.refetch()}
			>
				{(home) => (
					<Stack spacing={{ xs: 3.5, md: 5 }}>
						{home.continueListening.length > 0 ? (
							<Box component="section">
								<Typography variant="h6" sx={{ mb: 1.5 }}>Continue listening</Typography>
								<TrackRail
									items={home.continueListening.map((entry) => ({
										track: entry.track,
										positionMs: entry.lastPositionMs,
										subtitle: `Resume at ${formatDuration(entry.lastPositionMs)}`
									}))}
								/>
							</Box>
						) : null}
						{home.recentlyPlayed.length > 0 ? (
							<Box component="section">
								<Typography variant="h6" sx={{ mb: 1.5 }}>Recently played</Typography>
								<TrackRail items={home.recentlyPlayed.map((entry) => ({ track: entry.track }))} />
							</Box>
						) : null}
						{home.recentlyAdded.length > 0 ? (
							<Box component="section">
								<Typography variant="h6" sx={{ mb: 1.5 }}>Recently added</Typography>
								<TrackRail items={home.recentlyAdded.map((track) => ({ track }))} />
							</Box>
						) : null}
						{home.playlists.length > 0 ? (
							<Box component="section">
								<Typography variant="h6" sx={{ mb: 1.5 }}>{t('nav_playlists')}</Typography>
								<PlaylistRail playlists={home.playlists} />
							</Box>
						) : null}
					</Stack>
				)}
			</QueryState>
		</Stack>
	);
}
