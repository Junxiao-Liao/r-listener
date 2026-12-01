import { useParams } from 'react-router';
import { Button, Stack } from '@mui/material';
import { ArtistAvatar } from '../../components/media/ArtistAvatar';
import { MediaHero } from '../../components/media/MediaHero';
import { BackButton } from '../../components/navigation/BackButton';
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
		<Stack spacing={{ xs: 2.5, md: 4 }}>
			<BackButton fallback="/artists" />
			<QueryState isPending={artist.isPending} isError={artist.isError} error={artist.error} data={artist.data} loading={<TrackListSkeleton rows={2} />} onRetry={() => void artist.refetch()}>
				{(detail) => (
					<MediaHero
						accentSeed={detail.id}
						accentKind="artist"
						artwork={<ArtistAvatar id={detail.id} name={detail.name} size={132} mobileSize={96} />}
						title={detail.name}
						meta={`${t('artist_track_count', { count: detail.trackCount })} · ${t('artist_total_duration', { duration: formatDuration(detail.totalDurationMs) })}`}
						actions={(
							<>
								<Button variant="contained" startIcon={<PlayArrowRoundedIcon />} disabled={items.length === 0} onClick={() => playTracks(items)}>
									{t('artist_play_all')}
								</Button>
								<Button variant="outlined" startIcon={<QueueMusicRoundedIcon />} disabled={items.length === 0} onClick={() => enqueueTracks(items)}>
									{t('artist_add_to_queue')}
								</Button>
							</>
						)}
					/>
				)}
			</QueryState>
			<QueryState isPending={tracks.isPending} isError={tracks.isError} error={tracks.error} data={items} loading={<TrackListSkeleton rows={7} />} empty={items.length === 0} onRetry={() => void tracks.refetch()}>
				{(list) => <TrackList tracks={list} />}
			</QueryState>
		</Stack>
	);
}
