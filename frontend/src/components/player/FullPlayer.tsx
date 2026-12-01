import { useState } from 'react';
import { AppBar, Box, Dialog, IconButton, Slider, Stack, Tab, Tabs, Toolbar, Typography, useMediaQuery } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import QueueMusicRoundedIcon from '@mui/icons-material/QueueMusicRounded';
import LyricsRoundedIcon from '@mui/icons-material/LyricsRounded';
import { useTranslation } from 'react-i18next';
import { usePlayerStore } from '../../stores/player/player-store';
import { usePlayerUiStore } from '../../stores/ui/player-ui';
import { artworkPalette } from '../media/palette';
import { alphaCss } from '../../theme/color-mix';
import { CoverArt } from './CoverArt';
import { formatDuration } from './format';
import { TransportControls } from './TransportControls';
import { LyricsView } from './LyricsView';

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
	const palette = item ? artworkPalette(item.track.id, 'track') : null;
	const artworkSize = mobile ? (tab === 'lyrics' ? 152 : 232) : 350;
	const artworkShadow = palette ? alpha(palette.end, 0.3) : alphaCss(theme.vars.palette.primary.main, 0.3);

	return (
		<Dialog
			fullScreen
			open={open}
			onClose={() => setOpen(false)}
			slotProps={{
				paper: {
					sx: {
						color: 'text.primary',
						bgcolor: 'background.default',
						backgroundImage: palette
							? [
								`radial-gradient(circle at 50% -12%, ${alpha(palette.glow, 0.24)} 0%, transparent 42%)`,
								`radial-gradient(circle at -10% 38%, ${alpha(palette.start, 0.16)} 0%, transparent 38%)`,
								`linear-gradient(180deg, ${alphaCss(theme.vars.palette.background.default, 0.2)} 0%, ${theme.vars.palette.background.default} 78%)`
							].join(', ')
							: 'none'
					}
				}
			}}
		>
			<AppBar position="static" color="transparent" elevation={0} sx={{ pt: 'var(--rl-safe-top)', pl: 'var(--rl-safe-left)', pr: 'var(--rl-safe-right)' }}>
				<Toolbar sx={{ minHeight: 64, px: { xs: 1, sm: 2 } }}>
					<IconButton edge="start" onClick={() => setOpen(false)} aria-label={t('player_back')} sx={{ width: 44, height: 44 }}>
						<KeyboardArrowDownRoundedIcon />
					</IconButton>
					<Box sx={{ flex: 1, minWidth: 0, textAlign: 'center' }}>
						<Typography variant="overline" color="text.secondary" sx={{ display: 'block', lineHeight: 1.2, letterSpacing: '0.12em' }}>
							{t('app_name')}
						</Typography>
						<Typography variant="subtitle2" noWrap sx={{ fontWeight: 760 }}>{t('player_now_playing')}</Typography>
					</Box>
					<IconButton onClick={() => setQueueOpen(true)} aria-label={t('player_view_queue')} sx={{ width: 44, height: 44 }}>
						<QueueMusicRoundedIcon />
					</IconButton>
				</Toolbar>
			</AppBar>
			{item ? (
				<Box
					sx={{
						flex: 1,
						minHeight: 0,
						display: 'flex',
						justifyContent: 'center',
						overflow: 'auto',
						px: { xs: 2, md: 5 },
						pl: { xs: 'calc(16px + var(--rl-safe-left))', md: 5 },
						pr: { xs: 'calc(16px + var(--rl-safe-right))', md: 5 },
						py: { xs: 1, md: 3 },
						pb: { xs: 'calc(18px + var(--rl-safe-bottom))', md: 4 }
					}}
				>
					<Stack spacing={{ xs: 1.75, md: 3 }} sx={{ width: 'min(760px, 100%)', minHeight: '100%', alignItems: 'center', justifyContent: { xs: 'flex-start', md: 'center' } }}>
						<Box
							sx={{
								width: artworkSize,
								height: artworkSize,
								flexShrink: 0,
								borderRadius: artworkSize > 200 ? '32px' : '24px',
								overflow: 'hidden',
								boxShadow: `0 24px 64px ${artworkShadow}`,
								transition: 'width 220ms ease, height 220ms ease, border-radius 220ms ease'
							}}
						>
							<CoverArt url={item.track.coverUrl} title={item.track.title} seed={item.track.id} size={artworkSize} />
						</Box>
						<Box sx={{ textAlign: 'center', minWidth: 0, width: '100%' }}>
							<Typography variant={mobile ? 'h5' : 'h4'} sx={{ overflowWrap: 'anywhere' }}>{item.track.title}</Typography>
							<Typography variant="h6" color="text.secondary" sx={{ overflowWrap: 'anywhere', mt: 0.25 }}>
								{item.track.artists.map((artist) => artist.name).join(', ') || 'Unknown artist'}
							</Typography>
							{item.track.album ? <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>{item.track.album}</Typography> : null}
						</Box>
						<Tabs
							value={tab}
							onChange={(_, value: 'player' | 'lyrics') => setTab(value)}
							sx={{ minHeight: 42, '& .MuiTab-root': { minHeight: 42, textTransform: 'none', fontWeight: 700 } }}
						>
							<Tab value="player" label={t('nav_player')} />
							<Tab value="lyrics" label={t('player_view_lyrics')} icon={<LyricsRoundedIcon />} iconPosition="start" />
						</Tabs>
						{tab === 'lyrics' ? <LyricsView track={item.track} /> : null}
						<Box sx={{ width: '100%', mt: 'auto' }}>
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
				<Box sx={{ flex: 1, display: 'grid', placeItems: 'center', p: 4, pb: 'calc(32px + var(--rl-safe-bottom))', textAlign: 'center' }}>
					<Box>
						<Typography variant="h5" sx={{ mb: 1 }}>{t('player_no_track')}</Typography>
						<Typography color="text.secondary">{t('player_no_track_hint')}</Typography>
					</Box>
				</Box>
			)}
		</Dialog>
	);
}
