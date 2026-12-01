import { useEffect, useMemo, useRef } from 'react';
import { Box, Button, CircularProgress, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { TrackDto } from '../../api/client';
import { usePlayerStore } from '../../stores/player/player-store';
import { useTrackQuery } from '../../queries/tracks';
import { formatDuration } from './format';
import { activeLineIndex, parseSyncedLrc } from './lyrics';

export function LyricsView({ track }: { track: TrackDto }) {
	const { t } = useTranslation();
	const positionMs = usePlayerStore((state) => state.positionMs);
	const status = usePlayerStore((state) => state.status);
	const seek = usePlayerStore((state) => state.seek);
	const play = usePlayerStore((state) => state.play);
	const containerRef = useRef<HTMLDivElement | null>(null);
	const needsLyrics = !track.lyricsLrc && track.lyricsStatus !== 'none';
	const detail = useTrackQuery(track.id, needsLyrics);
	const source = track.lyricsLrc ? track : detail.data ?? track;
	const lines = useMemo(
		() => (source.lyricsStatus === 'synced' && source.lyricsLrc ? parseSyncedLrc(source.lyricsLrc) : []),
		[source.lyricsStatus, source.lyricsLrc]
	);
	const activeIndex = activeLineIndex(lines, positionMs);

	useEffect(() => {
		if (activeIndex < 0 || !containerRef.current) return;
		const active = containerRef.current.querySelector(`[data-line-index="${activeIndex}"]`);
		active?.scrollIntoView({ block: 'center', behavior: 'smooth' });
	}, [activeIndex]);

	if (needsLyrics && detail.isPending) {
		return (
			<Box sx={{ width: '100%', minHeight: 180, display: 'grid', placeItems: 'center', borderRadius: 4, bgcolor: 'action.hover' }}>
				<CircularProgress size={28} aria-label={t('state_loading')} />
			</Box>
		);
	}

	if (!source.lyricsLrc || source.lyricsStatus === 'none') {
		return (
			<Box sx={{ width: '100%', minHeight: 180, display: 'grid', placeItems: 'center', borderRadius: 4, bgcolor: 'action.hover' }}>
				<Typography color="text.secondary">{t('lyrics_status_none')}</Typography>
			</Box>
		);
	}

	if (source.lyricsStatus === 'plain' || source.lyricsStatus === 'invalid') {
		return (
			<Box sx={{ width: '100%', maxHeight: 320, overflow: 'auto', p: 3, borderRadius: 4, bgcolor: 'action.hover' }}>
				{source.lyricsStatus === 'invalid' ? (
					<Typography color="warning.main" sx={{ mb: 2 }}>{t('lyrics_status_invalid')}</Typography>
				) : null}
				<Typography component="pre" sx={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', m: 0 }}>
					{source.lyricsLrc}
				</Typography>
			</Box>
		);
	}

	return (
		<Box ref={containerRef} sx={{ width: '100%', maxHeight: 320, overflow: 'auto', px: 1, py: 6, borderRadius: 4, bgcolor: 'action.hover' }}>
			<Stack spacing={0.5}>
				{lines.map((line, index) => {
					const active = index === activeIndex;
					return (
						<Button
							key={`${line.timeMs}-${index}`}
							data-line-index={index}
							onClick={() => {
								seek(line.timeMs);
								if (status !== 'playing') play();
							}}
							sx={{
								justifyContent: 'flex-start',
								alignItems: 'baseline',
								gap: 2,
								px: 2,
								py: 1,
								borderRadius: 3,
								color: active ? 'text.primary' : 'text.secondary',
								bgcolor: active ? 'color-mix(in srgb, var(--rl-accent) 12%, transparent)' : 'transparent',
								fontWeight: active ? 760 : 430,
								textTransform: 'none',
								opacity: active ? 1 : 0.54,
								filter: active ? 'none' : 'blur(1.15px)',
								transform: active ? 'scale(1.025)' : 'scale(1)',
								transformOrigin: 'left center',
								transition: 'opacity 160ms ease, filter 160ms ease, transform 160ms ease, background-color 160ms ease',
								'&:hover': {
									opacity: 1,
									filter: 'none',
									bgcolor: active ? 'color-mix(in srgb, var(--rl-accent) 14%, transparent)' : 'action.hover'
								}
							}}
						>
							<Typography variant="caption" color="text.disabled" className="rl-numeric" sx={{ width: 44, flexShrink: 0 }}>
								{formatDuration(line.timeMs)}
							</Typography>
							<Typography variant="body1" sx={{ textAlign: 'left', fontWeight: 'inherit', fontSize: active ? '1.03rem' : undefined }}>{line.text || ' '}</Typography>
						</Button>
					);
				})}
			</Stack>
		</Box>
	);
}
