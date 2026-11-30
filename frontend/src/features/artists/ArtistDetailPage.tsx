import { useParams } from 'react-router';
import { Box, Button, Stack, Typography } from '@mui/material';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import QueueMusicRoundedIcon from '@mui/icons-material/QueueMusicRounded';
import { useTranslation } from 'react-i18next';
import { useArtistQuery, useArtistTracksQuery } from '../../queries/artists';
import { QueryState } from '../../components/QueryState';
import { TrackListSkeleton } from '../../components/skeletons';
import { TrackList } from '../library/TrackList';
import { formatDuration } from '../../components/player/format';
import { usePlayerStore } from '../../stores/player/player-store';

export function ArtistDetailPage() {
	const { t } = useTranslation();
	const { artistId = '' } = useParams();
	const artist = useArtistQuery(artistId);
	const tracks = useArtistTracksQuery(artistId);
	const playTracks = usePlayerStore((state) => state.playTracks);
	const enqueueTracks = usePlayerStore((state) => state.enqueueTracks);
	const items = tracks.data?.items ?? [];

	return (
		<Stack spacing={4}>
			<QueryState isPending={artist.isPending} isError={artist.isError} error={artist.error} data={artist.data} loading={<TrackListSkeleton rows={2} />} onRetry={() => void artist.refetch()}>
				{(detail) => (
					<Stack direction={{ xs: 'column', md: 'row' }} spacing={3} sx={{ alignItems: { md: 'flex-end' } }}>
						<Box sx={{ width: 132, height: 132, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: 'primary.main', color: 'primary.contrastText', flexShrink: 0 }}>
							<PersonRoundedIcon sx={{ fontSize: 76 }} />
						</Box>
						<Box sx={{ flex: 1 }}>
							<Typography variant="h4">{detail.name}</Typography>
							<Typography color="text.secondary">
								{t('artist_track_count', { count: detail.trackCount })} · {t('artist_total_duration', { duration: formatDuration(detail.totalDurationMs) })}
							</Typography>
						</Box>
						<Stack direction="row" spacing={1}>
							<Button variant="contained" startIcon={<PlayArrowRoundedIcon />} disabled={items.length === 0} onClick={() => playTracks(items)}>
								{t('artist_play_all')}
							</Button>
							<Button variant="outlined" startIcon={<QueueMusicRoundedIcon />} disabled={items.length === 0} onClick={() => enqueueTracks(items)}>
								{t('artist_add_to_queue')}
							</Button>
						</Stack>
					</Stack>
				)}
			</QueryState>
			<QueryState isPending={tracks.isPending} isError={tracks.isError} error={tracks.error} data={items} loading={<TrackListSkeleton rows={7} />} empty={items.length === 0} onRetry={() => void tracks.refetch()}>
				{(list) => <TrackList tracks={list} />}
			</QueryState>
		</Stack>
	);
}
