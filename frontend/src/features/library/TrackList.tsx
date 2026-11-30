import { useEffect, useRef } from 'react';
import { Link as RouterLink } from 'react-router';
import { Box, Divider, IconButton, Link, List, ListItem, ListItemButton, ListItemText, Stack, Typography } from '@mui/material';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import type { TrackDto } from '../../api/client';
import { usePlayerStore } from '../../stores/player/player-store';
import { CoverArt } from '../../components/player/CoverArt';
import { TrackActionsMenu } from '../../components/player/TrackActionsMenu';
import { formatDuration } from '../../components/player/format';

export function TrackList({ tracks, onEndReached }: { tracks: TrackDto[]; onEndReached?: (() => void) | undefined }) {
	const playTracks = usePlayerStore((state) => state.playTracks);
	const sentinelRef = useRef<HTMLDivElement | null>(null);

	useEffect(() => {
		const sentinel = sentinelRef.current;
		if (!sentinel || !onEndReached) return undefined;
		const observer = new IntersectionObserver((entries) => {
			if (entries.some((entry) => entry.isIntersecting)) onEndReached();
		}, { rootMargin: '600px' });
		observer.observe(sentinel);
		return () => observer.disconnect();
	}, [onEndReached]);

	return (
		<>
			<List disablePadding>
				{tracks.map((track, index) => (
					<Box key={track.id}>
						<ListItem
							disablePadding
							secondaryAction={
								<Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
									<IconButton onClick={() => playTracks([track])} aria-label="Play">
										<PlayArrowRoundedIcon />
									</IconButton>
									<TrackActionsMenu track={track} />
								</Stack>
							}
						>
							<ListItemButton onClick={() => playTracks(tracks, index)} sx={{ py: 1.5, pr: 12 }}>
								<CoverArt url={track.coverUrl} title={track.title} size={50} />
								<ListItemText
									sx={{ ml: 1.5, minWidth: 0 }}
									disableTypography
									primary={
										<Link component={RouterLink} to={`/library/${track.id}`} color="text.primary" underline="hover" onClick={(event) => event.stopPropagation()} sx={{ display: 'block', fontWeight: 650 }} noWrap>
											{track.title}
										</Link>
									}
									secondary={
										<Box sx={{ display: 'flex', gap: 0.5, minWidth: 0, alignItems: 'center', flexWrap: 'wrap' }}>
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
											{track.album ? <Typography component="span" variant="body2" color="text.secondary" noWrap> · {track.album}</Typography> : null}
										</Box>
									}
								/>
								<Typography variant="body2" color="text.secondary" sx={{ ml: 2, fontVariantNumeric: 'tabular-nums' }}>
									{formatDuration(track.durationMs)}
								</Typography>
							</ListItemButton>
						</ListItem>
						{index < tracks.length - 1 ? <Divider variant="inset" component="li" /> : null}
					</Box>
				))}
			</List>
			<div ref={sentinelRef} />
		</>
	);
}
