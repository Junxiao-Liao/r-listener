import { useEffect } from 'react';
import { Box, IconButton, LinearProgress, Paper, Slider, Stack, Typography, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import QueueMusicRoundedIcon from '@mui/icons-material/QueueMusicRounded';
import KeyboardArrowUpRoundedIcon from '@mui/icons-material/KeyboardArrowUpRounded';
import VolumeUpRoundedIcon from '@mui/icons-material/VolumeUpRounded';
import VolumeOffRoundedIcon from '@mui/icons-material/VolumeOffRounded';
import { useTranslation } from 'react-i18next';
import { usePlayerStore } from '../../stores/player/player-store';
import { usePlayerUiStore } from '../../stores/ui/player-ui';
import { CoverArt } from './CoverArt';
import { formatDuration } from './format';
import { TransportControls } from './TransportControls';

function editableTarget(target: EventTarget | null) {
	return target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

export function PlayerBar() {
	const { t } = useTranslation();
	const theme = useTheme();
	const mobile = useMediaQuery(theme.breakpoints.down('md'));
	const queue = usePlayerStore((state) => state.queue);
	const currentItemId = usePlayerStore((state) => state.currentItemId);
	const positionMs = usePlayerStore((state) => state.positionMs);
	const durationMs = usePlayerStore((state) => state.durationMs);
	const volume = usePlayerStore((state) => state.volume);
	const muted = usePlayerStore((state) => state.muted);
	const seek = usePlayerStore((state) => state.seek);
	const setVolume = usePlayerStore((state) => state.setVolume);
	const toggleMute = usePlayerStore((state) => state.toggleMute);
	const togglePlay = usePlayerStore((state) => state.togglePlay);
	const next = usePlayerStore((state) => state.next);
	const previous = usePlayerStore((state) => state.previous);
	const setFullPlayerOpen = usePlayerUiStore((state) => state.setFullPlayerOpen);
	const setQueueOpen = usePlayerUiStore((state) => state.setQueueOpen);
	const item = queue.find((entry) => entry.id === currentItemId) ?? null;

	useEffect(() => {
		const listener = (event: KeyboardEvent) => {
			if (editableTarget(event.target)) return;
			if (event.code === 'Space') {
				event.preventDefault();
				togglePlay();
			} else if (event.key === 'ArrowRight') {
				next();
			} else if (event.key === 'ArrowLeft') {
				previous();
			}
		};
		window.addEventListener('keydown', listener);
		return () => window.removeEventListener('keydown', listener);
	}, [togglePlay, next, previous]);

	if (!item) return null;

	const progress = durationMs > 0 ? Math.min(100, (positionMs / durationMs) * 100) : 0;

	return (
		<Paper
			role="region"
			aria-label={t('player_bar')}
			elevation={8}
			sx={{
				position: 'fixed',
				left: { xs: 0, md: 88 },
				right: 0,
				bottom: { xs: 56, md: 0 },
				zIndex: 30,
				borderRadius: 0,
				borderTop: 1,
				borderColor: 'divider',
				overflow: 'hidden'
			}}
		>
			<LinearProgress variant="determinate" value={progress} sx={{ height: 2 }} />
			<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr auto', md: '1fr auto 1fr' }, alignItems: 'center', gap: 2, px: 2, py: 1, minHeight: 72 }}>
				<Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 0 }}>
					<CoverArt url={item.track.coverUrl} title={item.track.title} size={52} />
					<Box sx={{ minWidth: 0, cursor: 'pointer' }} onClick={() => setFullPlayerOpen(true)}>
						<Typography variant="body2" noWrap sx={{ fontWeight: 650 }}>{item.track.title}</Typography>
						<Typography variant="caption" color="text.secondary" noWrap>
							{item.track.artists.map((artist) => artist.name).join(', ') || item.track.album || 'Unknown artist'}
						</Typography>
					</Box>
				</Stack>
				<Box sx={{ display: { xs: 'none', md: 'block' }, minWidth: 420 }}>
					<TransportControls />
					<Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
						<Typography variant="caption" color="text.secondary" sx={{ width: 42, textAlign: 'right' }}>{formatDuration(positionMs)}</Typography>
						<Slider
							size="small"
							aria-label={t('player_seek')}
							value={Math.min(positionMs, durationMs || positionMs)}
							max={durationMs || 1}
							onChange={(_, value) => seek(Array.isArray(value) ? (value[0] ?? 0) : value)}
						/>
						<Typography variant="caption" color="text.secondary" sx={{ width: 42 }}>{formatDuration(durationMs)}</Typography>
					</Stack>
				</Box>
				<Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', justifyContent: 'flex-end' }}>
					{!mobile ? (
						<>
							<IconButton onClick={toggleMute} aria-label="Mute">
								{muted || volume === 0 ? <VolumeOffRoundedIcon /> : <VolumeUpRoundedIcon />}
							</IconButton>
							<Slider
								size="small"
								aria-label="Volume"
								value={muted ? 0 : volume}
								min={0}
								max={1}
								step={0.01}
								onChange={(_, value) => setVolume(Array.isArray(value) ? (value[0] ?? 0) : value)}
								sx={{ width: 90 }}
							/>
						</>
					) : <TransportControls />}
					<IconButton onClick={() => setQueueOpen(true)} aria-label={t('player_view_queue')}>
						<QueueMusicRoundedIcon />
					</IconButton>
					<IconButton onClick={() => setFullPlayerOpen(true)} aria-label={t('player_open_full')}>
						<KeyboardArrowUpRoundedIcon />
					</IconButton>
				</Stack>
			</Box>
		</Paper>
	);
}
