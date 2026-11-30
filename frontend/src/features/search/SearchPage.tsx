import { useEffect, useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router';
import { Box, Card, CardActionArea, InputAdornment, Stack, TextField, Typography } from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import { ArtistAvatar } from '../../components/media/ArtistAvatar';
import { PlaylistArtwork } from '../../components/media/PlaylistArtwork';
import { useTranslation } from 'react-i18next';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useSearchQuery } from '../../queries/search';
import { QueryState } from '../../components/QueryState';
import { TrackListSkeleton } from '../../components/skeletons';
import { TrackList } from '../library/TrackList';
import { formatDuration } from '../../components/player/format';

export function SearchPage() {
	const { t } = useTranslation();
	const [params, setParams] = useSearchParams();
	const [input, setInput] = useState(params.get('q') ?? '');
	const q = useDebouncedValue(input.trim(), 250);
	const query = useSearchQuery(q);

	useEffect(() => {
		setParams(q ? { q } : {}, { replace: true });
	}, [q, setParams]);

	return (
		<Stack spacing={4}>
			<Box>
				<Typography variant="h4" sx={{ mb: 2 }}>{t('search_title')}</Typography>
				<TextField
					value={input}
					onChange={(event) => setInput(event.target.value)}
					placeholder={t('search_placeholder')}
					autoFocus
					fullWidth
					slotProps={{
						input: {
							startAdornment: (
								<InputAdornment position="start">
									<SearchRoundedIcon />
								</InputAdornment>
							)
						}
					}}
				/>
			</Box>
			{!q ? (
				<Box sx={{ py: 8, textAlign: 'center' }}>
					<Typography color="text.secondary">{t('search_start_hint')}</Typography>
				</Box>
			) : (
				<QueryState
					isPending={query.isPending}
					isError={query.isError}
					error={query.error}
					data={query.data}
					loading={<TrackListSkeleton rows={6} />}
					empty={
						(query.data?.tracks.length ?? 0) + (query.data?.artists.length ?? 0) + (query.data?.playlists.length ?? 0) === 0
					}
					emptyState={
						<Box sx={{ py: 8, textAlign: 'center' }}>
							<Typography color="text.secondary">{t('search_empty', { q })}</Typography>
						</Box>
					}
					onRetry={() => void query.refetch()}
				>
					{(results) => (
						<Stack spacing={5}>
							{results.tracks.length > 0 ? (
								<Box component="section">
									<Typography variant="h6" sx={{ mb: 1 }}>{t('search_tracks_section')}</Typography>
									<TrackList tracks={results.tracks} />
								</Box>
							) : null}
							{results.artists.length > 0 ? (
								<Box component="section">
									<Typography variant="h6" sx={{ mb: 2 }}>{t('nav_artists')}</Typography>
									<Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 2 }}>
										{results.artists.map((artist) => (
											<Card key={artist.id}>
												<CardActionArea component={RouterLink} to={`/artists/${artist.id}`} sx={{ p: 2 }}>
													<Box sx={{ mb: 1 }}>
														<ArtistAvatar id={artist.id} name={artist.name} size={56} />
													</Box>
													<Typography noWrap sx={{ fontWeight: 650 }}>{artist.name}</Typography>
												</CardActionArea>
											</Card>
										))}
									</Box>
								</Box>
							) : null}
							{results.playlists.length > 0 ? (
								<Box component="section">
									<Typography variant="h6" sx={{ mb: 2 }}>{t('search_playlists_section')}</Typography>
									<Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 2 }}>
										{results.playlists.map((playlist) => (
											<Card key={playlist.id}>
												<CardActionArea component={RouterLink} to={`/playlists/${playlist.id}`} sx={{ p: 2 }}>
													<Box sx={{ mb: 1 }}>
														<PlaylistArtwork id={playlist.id} name={playlist.name} size={56} />
													</Box>
													<Typography noWrap sx={{ fontWeight: 650 }}>{playlist.name}</Typography>
													<Typography variant="body2" color="text.secondary">
														{playlist.trackCount} tracks · {formatDuration(playlist.totalDurationMs)}
													</Typography>
												</CardActionArea>
											</Card>
										))}
									</Box>
								</Box>
							) : null}
						</Stack>
					)}
				</QueryState>
			)}
		</Stack>
	);
}
