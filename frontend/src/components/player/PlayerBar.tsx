import { useEffect } from 'react';
import { Box, ButtonBase, IconButton, LinearProgress, Paper, Slider, Stack, Typography, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { alphaCss } from '../../theme/color-mix';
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
			elevation={0}
			sx={{
				position: 'fixed',
				left: { xs: 'calc(8px + var(--rl-safe-left))', md: 'var(--rl-sidebar-width)' },
				right: { xs: 'calc(8px + var(--rl-safe-right))', md: 0 },
				bottom: { xs: 'calc(70px + var(--rl-safe-bottom))', md: 0 },
				zIndex: 35,
				borderRadius: { xs: '16px', md: 0 },
				border: { xs: '1px solid var(--rl-hairline-strong)', md: '0' },
				borderTop: '1px solid var(--rl-hairline-strong)',
				bgcolor: { xs: alphaCss(theme.vars.palette.background.paper, 0.92), md: 'var(--rl-surface-nav)' },
				backdropFilter: 'blur(24px) saturate(1.15)',
				WebkitBackdropFilter: 'blur(24px) saturate(1.15)',
				boxShadow: 'none',
				overflow: 'hidden',
				'&::before': {
					content: '""',
					position: 'absolute',
					inset: 0,
					background: 'radial-gradient(circle at 18% 50%, color-mix(in srgb, var(--rl-accent) 10%, transparent) 0, transparent 24rem)',
					pointerEvents: 'none'
				}
			}}
		>
			<LinearProgress variant="determinate" value={progress} sx={{ position: 'relative', zIndex: 1, height: 3, bgcolor: 'transparent', '& .MuiLinearProgress-bar': { borderRadius: 999 } }} />
			<Box
				sx={{
					position: 'relative',
					zIndex: 1,
					display: 'grid',
					gridTemplateColumns: { xs: 'minmax(0, 1fr) auto', md: 'minmax(190px, 1fr) minmax(340px, 1.8fr) minmax(190px, 1fr)' },
					alignItems: 'center',
					gap: { xs: 1, md: 2 },
					px: { xs: 1, sm: 2, md: 2.5 },
					py: { xs: 0.75, md: 0.9 },
					minHeight: { xs: 62, md: 78 }
				}}
			>
				<ButtonBase
					onClick={() => setFullPlayerOpen(true)}
					aria-label={`${t('player_open_full')}: ${item.track.title}`}
					sx={{ width: '100%', minWidth: 0, justifyContent: 'flex-start', textAlign: 'left', borderRadius: 2, px: 0.25 }}
				>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, md: 1.5 }, minWidth: 0, width: '100%' }}>
						<CoverArt url={item.track.coverUrl} title={item.track.title} seed={item.track.id} size={52} mobileSize={48} />
						<Box sx={{ minWidth: 0, flex: 1 }}>
							<Typography variant="body2" noWrap sx={{ fontWeight: 650 }}>{item.track.title}</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
								{item.track.artists.map((artist) => artist.name).join(', ') || item.track.album || 'Unknown artist'}
							</Typography>
						</Box>
					</Box>
				</ButtonBase>
				<Box sx={{ display: { xs: 'none', md: 'block' }, width: 'min(520px, 42vw)', justifySelf: 'center' }}>
					<TransportControls />
					<Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
						<Typography variant="caption" color="text.secondary" className="rl-numeric" sx={{ width: 42, textAlign: 'right', flexShrink: 0 }}>{formatDuration(positionMs)}</Typography>
						<Slider
							size="small"
							aria-label={t('player_seek')}
							value={Math.min(positionMs, durationMs || positionMs)}
							max={durationMs || 1}
							onChange={(_, value) => seek(Array.isArray(value) ? (value[0] ?? 0) : value)}
							sx={{ flex: 1 }}
						/>
						<Typography variant="caption" color="text.secondary" className="rl-numeric" sx={{ width: 42, flexShrink: 0 }}>{formatDuration(durationMs)}</Typography>
					</Stack>
				</Box>
				<Stack direction="row" spacing={0.25} sx={{ alignItems: 'center', justifyContent: 'flex-end', minWidth: 0 }}>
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
					) : <TransportControls compact />}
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
