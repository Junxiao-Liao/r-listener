import { useEffect, useRef } from 'react';
import { Link as RouterLink } from 'react-router';
import { Box, IconButton, Link, List, ListItem, ListItemButton, ListItemText, Stack, Typography } from '@mui/material';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import PauseRoundedIcon from '@mui/icons-material/PauseRounded';
import GraphicEqRoundedIcon from '@mui/icons-material/GraphicEqRounded';
import { useTranslation } from 'react-i18next';
import type { TrackDto } from '../../api/client';
import { usePlayerStore } from '../../stores/player/player-store';
import { CoverArt } from '../../components/player/CoverArt';
import { TrackActionsMenu } from '../../components/player/TrackActionsMenu';
import { formatDuration } from '../../components/player/format';
import { optionalAlphaAnchorId } from '../../components/navigation/alpha-index';

export function TrackList({
	tracks,
	onEndReached,
	alphaIndex
}: {
	tracks: TrackDto[];
	onEndReached?: (() => void) | undefined;
	alphaIndex?: { scope: string; leaders: readonly (string | null)[] } | undefined;
}) {
	const { t } = useTranslation();
	const playTracks = usePlayerStore((state) => state.playTracks);
	const togglePlay = usePlayerStore((state) => state.togglePlay);
	const status = usePlayerStore((state) => state.status);
	const currentTrackId = usePlayerStore((state) => state.queue.find((item) => item.id === state.currentItemId)?.track.id ?? null);
	const sentinelRef = useRef<HTMLDivElement | null>(null);

	useEffect(() => {
		const sentinel = sentinelRef.current;
		if (!sentinel || !onEndReached) return undefined;
		const observer = new IntersectionObserver((entries) => {
			if (entries.some((entry) => entry.isIntersecting)) onEndReached();
		}, { rootMargin: '1200px' });
		observer.observe(sentinel);
		return () => observer.disconnect();
	}, [onEndReached]);

	return (
		<>
			<List disablePadding sx={{ py: 0.5 }}>
				{tracks.map((track, index) => {
					const current = track.id === currentTrackId;
					const playing = current && (status === 'playing' || status === 'loading');
					const activate = () => {
						if (current) togglePlay();
						else playTracks(tracks, index);
					};
					return (
						<ListItem
							key={track.id}
							disablePadding
							data-playing={current || undefined}
							id={alphaIndex ? optionalAlphaAnchorId(alphaIndex.scope, alphaIndex.leaders[index]) : undefined}
							sx={{
								mb: 0.5,
								borderRadius: '16px',
								bgcolor: current ? 'action.selected' : 'transparent',
								contentVisibility: 'auto',
								containIntrinsicSize: '68px',
								transition: 'background-color 150ms ease',
								'&:hover': { bgcolor: current ? 'action.selected' : 'action.hover' }
							}}
							secondaryAction={
								<Stack direction="row" spacing={0.25} sx={{ alignItems: 'center' }}>
									{current ? <GraphicEqRoundedIcon color="primary" sx={{ display: { xs: 'none', sm: 'block' }, mr: 0.25 }} aria-hidden /> : null}
									<IconButton onClick={activate} aria-label={playing ? t('player_pause') : t('player_play')} sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
										{playing ? <PauseRoundedIcon /> : <PlayArrowRoundedIcon />}
									</IconButton>
									<TrackActionsMenu track={track} />
								</Stack>
							}
						>
							<ListItemButton onClick={activate} sx={{ py: { xs: 0.9, sm: 1.15 }, pr: { xs: 6.5, sm: 13 }, alignItems: 'center', borderRadius: '16px' }}>
								<CoverArt url={track.coverUrl} title={track.title} seed={track.id} size={52} mobileSize={48} />
								<ListItemText
									sx={{ ml: 1.5, minWidth: 0 }}
									disableTypography
									primary={
										<Link
											component={RouterLink}
											to={`/library/${track.id}`}
											color="text.primary"
											underline="hover"
											onClick={(event) => event.stopPropagation()}
											sx={{ display: 'block', fontWeight: current ? 800 : 680, letterSpacing: '-0.012em' }}
											noWrap
										>
											{track.title}
										</Link>
									}
									secondary={
										<Box component="span" sx={{ display: 'block', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', mt: 0.15 }}>
											{track.artists.map((artist, artistIndex) => (
												<span key={artist.id}>
													{artistIndex > 0 ? ', ' : ''}
													<Link
														component={RouterLink}
														to={`/artists/${artist.id}`}
														color="text.secondary"
														underline="hover"
														onClick={(event) => event.stopPropagation()}
													>
														{artist.name}
													</Link>
												</span>
											))}
											{track.album ? (
												<Typography component="span" variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'inline' } }}>
													 · {track.album}
												</Typography>
											) : null}
											<Typography component="span" variant="body2" color="text.secondary" sx={{ display: { xs: 'inline', sm: 'none' } }}>
												 · {formatDuration(track.durationMs)}
											</Typography>
										</Box>
									}
								/>
								<Typography variant="body2" color="text.secondary" className="rl-numeric" sx={{ ml: 2, display: { xs: 'none', sm: 'block' }, flexShrink: 0 }}>
									{formatDuration(track.durationMs)}
								</Typography>
							</ListItemButton>
						</ListItem>
					);
				})}
			</List>
			<div ref={sentinelRef} />
		</>
	);
}
