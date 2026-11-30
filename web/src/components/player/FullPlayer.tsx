import { useState } from 'react';
import { AppBar, Box, Dialog, IconButton, Slider, Stack, Tab, Tabs, Toolbar, Typography, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import QueueMusicRoundedIcon from '@mui/icons-material/QueueMusicRounded';
import LyricsRoundedIcon from '@mui/icons-material/LyricsRounded';
import { useTranslation } from 'react-i18next';
import { usePlayerStore } from '../../stores/player/player-store';
import { usePlayerUiStore } from '../../stores/ui/player-ui';
import { CoverArt } from './CoverArt';
import { formatDuration } from './format';
import { TransportControls } from './TransportControls';

export function FullPlayer() {
	const { t } = useTranslation();
	const theme = useTheme();
	const mobile = useMediaQuery(theme.breakpoints.down('md'));
	const open = usePlayerUiStore((state) => state.fullPlayerOpen);
	const setOpen = usePlayerUiStore((state) => state.setFullPlayerOpen);
	const setQueueOpen = usePlayerUiStore((state) => state.setQueueOpen);
	const queue = usePlayerStore((state) => state.queue);
	const currentItemId = usePlayerStore((state) => state.currentItemId);
	const positionMs = usePlayerStore((state) => state.positionMs);
	const durationMs = usePlayerStore((state) => state.durationMs);
	const seek = usePlayerStore((state) => state.seek);
	const volume = usePlayerStore((state) => state.volume);
	const muted = usePlayerStore((state) => state.muted);
	const setVolume = usePlayerStore((state) => state.setVolume);
	const [tab, setTab] = useState<'player' | 'lyrics'>('player');
	const item = queue.find((entry) => entry.id === currentItemId) ?? null;

	return (
		<Dialog fullScreen open={open} onClose={() => setOpen(false)}>
			<AppBar position="static" color="transparent" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
				<Toolbar>
					<IconButton edge="start" onClick={() => setOpen(false)} aria-label={t('player_back')}>
						<CloseRoundedIcon />
					</IconButton>
					<Typography variant="h6" sx={{ flex: 1 }}>{t('nav_player')}</Typography>
					<IconButton onClick={() => setQueueOpen(true)} aria-label={t('player_view_queue')}>
						<QueueMusicRoundedIcon />
					</IconButton>
				</Toolbar>
			</AppBar>
			{item ? (
				<Box sx={{ flex: 1, display: 'grid', placeItems: 'center', p: { xs: 2, md: 5 }, overflow: 'auto' }}>
					<Stack spacing={4} sx={{ width: 'min(760px, 100%)', alignItems: 'center' }}>
						<CoverArt url={item.track.coverUrl} title={item.track.title} size={mobile ? 280 : 360} />
						<Box sx={{ textAlign: 'center' }}>
							<Typography variant={mobile ? 'h5' : 'h4'}>{item.track.title}</Typography>
							<Typography variant="h6" color="text.secondary">
								{item.track.artists.map((artist) => artist.name).join(', ') || 'Unknown artist'}
							</Typography>
							{item.track.album ? <Typography color="text.secondary">{item.track.album}</Typography> : null}
						</Box>
						<Tabs value={tab} onChange={(_, value: 'player' | 'lyrics') => setTab(value)}>
							<Tab value="player" label={t('nav_player')} />
							<Tab value="lyrics" label={t('player_view_lyrics')} icon={<LyricsRoundedIcon />} iconPosition="start" />
						</Tabs>
						{tab === 'lyrics' ? (
							<Box sx={{ width: '100%', minHeight: 180, p: 3, borderRadius: 4, bgcolor: 'action.hover' }}>
								<Typography color="text.secondary" sx={{ textAlign: 'center' }}>
									{item.track.lyricsStatus === 'none' ? t('lyrics_status_none') : 'Synced lyrics arrive in the next surface.'}
								</Typography>
							</Box>
						) : null}
						<Box sx={{ width: '100%' }}>
							<Slider
								aria-label={t('player_seek')}
								value={Math.min(positionMs, durationMs || positionMs)}
								max={durationMs || 1}
								onChange={(_, value) => seek(Array.isArray(value) ? (value[0] ?? 0) : value)}
							/>
							<Stack direction="row" sx={{ justifyContent: 'space-between' }}>
								<Typography variant="caption" color="text.secondary">{formatDuration(positionMs)}</Typography>
								<Typography variant="caption" color="text.secondary">{formatDuration(durationMs)}</Typography>
							</Stack>
						</Box>
						<TransportControls size="large" />
						{!mobile ? (
							<Slider
								aria-label="Volume"
								value={muted ? 0 : volume}
								min={0}
								max={1}
								step={0.01}
								onChange={(_, value) => setVolume(Array.isArray(value) ? (value[0] ?? 0) : value)}
								sx={{ width: 240 }}
							/>
						) : null}
					</Stack>
				</Box>
			) : (
				<Box sx={{ flex: 1, display: 'grid', placeItems: 'center', p: 4, textAlign: 'center' }}>
					<Box>
						<Typography variant="h5" sx={{ mb: 1 }}>{t('player_no_track')}</Typography>
						<Typography color="text.secondary">{t('player_no_track_hint')}</Typography>
					</Box>
				</Box>
			)}
		</Dialog>
	);
}
