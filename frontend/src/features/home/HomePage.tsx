import { Alert, Box, Button, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';
import { QueryState } from '../../components/QueryState';
import { CardRailSkeleton } from '../../components/skeletons';
import { formatDuration } from '../../components/player/format';
import { useHomeQuery } from '../../queries/home';
import { TrackRail } from './TrackRail';
import { PlaylistRail } from './PlaylistRail';

export function HomePage() {
	const { t } = useTranslation();
	const query = useHomeQuery(8);
	const empty = query.data
		? query.data.continueListening.length + query.data.recentlyPlayed.length + query.data.recentlyAdded.length + query.data.playlists.length === 0
		: false;

	return (
		<Stack spacing={5}>
			<Box>
				<Typography variant="h4">{t('nav_home')}</Typography>
				<Typography color="text.secondary">Jump back in, rediscover your library, and keep listening.</Typography>
			</Box>
			<QueryState
				isPending={query.isPending}
				isError={query.isError}
				error={query.error}
				data={query.data}
				loading={<CardRailSkeleton cards={5} />}
				empty={empty}
				emptyState={
					<Alert severity="info" action={<Button component={RouterLink} to="/upload">Upload music</Button>}>
						Your listening surface appears here once your workspace has music.
					</Alert>
				}
				onRetry={() => void query.refetch()}
			>
				{(home) => (
					<Stack spacing={5}>
						{home.continueListening.length > 0 ? (
							<Box component="section">
								<Typography variant="h6" sx={{ mb: 2 }}>Continue listening</Typography>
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
								<Typography variant="h6" sx={{ mb: 2 }}>Recently played</Typography>
								<TrackRail items={home.recentlyPlayed.map((entry) => ({ track: entry.track }))} />
							</Box>
						) : null}
						{home.recentlyAdded.length > 0 ? (
							<Box component="section">
								<Typography variant="h6" sx={{ mb: 2 }}>Recently added</Typography>
								<TrackRail items={home.recentlyAdded.map((track) => ({ track }))} />
							</Box>
						) : null}
						{home.playlists.length > 0 ? (
							<Box component="section">
								<Typography variant="h6" sx={{ mb: 2 }}>{t('nav_playlists')}</Typography>
								<PlaylistRail playlists={home.playlists} />
							</Box>
						) : null}
					</Stack>
				)}
			</QueryState>
		</Stack>
	);
}
