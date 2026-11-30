import { useEffect, useMemo, useRef } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { TrackDto } from '../../api/client';
import { usePlayerStore } from '../../stores/player/player-store';
import { formatDuration } from './format';
import { activeLineIndex, parseSyncedLrc } from './lyrics';

export function LyricsView({ track }: { track: TrackDto }) {
	const { t } = useTranslation();
	const positionMs = usePlayerStore((state) => state.positionMs);
	const status = usePlayerStore((state) => state.status);
	const seek = usePlayerStore((state) => state.seek);
	const play = usePlayerStore((state) => state.play);
	const containerRef = useRef<HTMLDivElement | null>(null);
	const lines = useMemo(
		() => (track.lyricsStatus === 'synced' && track.lyricsLrc ? parseSyncedLrc(track.lyricsLrc) : []),
		[track.lyricsStatus, track.lyricsLrc]
	);
	const activeIndex = activeLineIndex(lines, positionMs);

	useEffect(() => {
		if (activeIndex < 0 || !containerRef.current) return;
		const active = containerRef.current.querySelector(`[data-line-index="${activeIndex}"]`);
		active?.scrollIntoView({ block: 'center', behavior: 'smooth' });
	}, [activeIndex]);

	if (!track.lyricsLrc || track.lyricsStatus === 'none') {
		return (
			<Box sx={{ width: '100%', minHeight: 180, display: 'grid', placeItems: 'center', borderRadius: 4, bgcolor: 'action.hover' }}>
				<Typography color="text.secondary">{t('lyrics_status_none')}</Typography>
			</Box>
		);
	}

	if (track.lyricsStatus === 'plain' || track.lyricsStatus === 'invalid') {
		return (
			<Box sx={{ width: '100%', maxHeight: 320, overflow: 'auto', p: 3, borderRadius: 4, bgcolor: 'action.hover' }}>
				{track.lyricsStatus === 'invalid' ? (
					<Typography color="warning.main" sx={{ mb: 2 }}>{t('lyrics_status_invalid')}</Typography>
				) : null}
				<Typography component="pre" sx={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', m: 0 }}>
					{track.lyricsLrc}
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
								bgcolor: active ? 'action.selected' : 'transparent',
								fontWeight: active ? 700 : 400,
								textTransform: 'none'
							}}
						>
							<Typography variant="caption" color="text.secondary" sx={{ width: 44, flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
								{formatDuration(line.timeMs)}
							</Typography>
							<Typography variant="body1" sx={{ textAlign: 'left' }}>{line.text || ' '}</Typography>
						</Button>
					);
				})}
			</Stack>
		</Box>
	);
}
