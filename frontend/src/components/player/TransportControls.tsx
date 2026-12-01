import { IconButton, Stack, Tooltip } from '@mui/material';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import PauseRoundedIcon from '@mui/icons-material/PauseRounded';
import SkipNextRoundedIcon from '@mui/icons-material/SkipNextRounded';
import SkipPreviousRoundedIcon from '@mui/icons-material/SkipPreviousRounded';
import ShuffleRoundedIcon from '@mui/icons-material/ShuffleRounded';
import RepeatRoundedIcon from '@mui/icons-material/RepeatRounded';
import RepeatOneRoundedIcon from '@mui/icons-material/RepeatOneRounded';
import { useTranslation } from 'react-i18next';
import { usePlayerStore } from '../../stores/player/player-store';

export function TransportControls({ size = 'medium', compact = false }: { size?: 'medium' | 'large'; compact?: boolean }) {
	const { t } = useTranslation();
	const status = usePlayerStore((state) => state.status);
	const shuffle = usePlayerStore((state) => state.shuffle);
	const repeatMode = usePlayerStore((state) => state.repeatMode);
	const togglePlay = usePlayerStore((state) => state.togglePlay);
	const next = usePlayerStore((state) => state.next);
	const previous = usePlayerStore((state) => state.previous);
	const toggleShuffle = usePlayerStore((state) => state.toggleShuffle);
	const setRepeatMode = usePlayerStore((state) => state.setRepeatMode);
	const playing = status === 'playing' || status === 'loading';
	const playSize = size === 'large' ? 64 : 42;
	const iconSize = size === 'large' ? 42 : 28;
	const nextRepeat = repeatMode === 'off' ? 'all' : repeatMode === 'all' ? 'one' : 'off';

	return (
		<Stack direction="row" spacing={compact ? 0.25 : 1} sx={{ alignItems: 'center', justifyContent: 'center' }}>
			{!compact ? (
				<Tooltip title={t('player_shuffle')}>
					<IconButton color={shuffle ? 'primary' : 'default'} onClick={toggleShuffle} aria-label={t('player_shuffle')}>
						<ShuffleRoundedIcon />
					</IconButton>
				</Tooltip>
			) : null}
			{!compact ? (
				<Tooltip title={t('player_prev')}>
					<IconButton onClick={previous} aria-label={t('player_prev')}>
						<SkipPreviousRoundedIcon sx={{ fontSize: iconSize * 0.8 }} />
					</IconButton>
				</Tooltip>
			) : null}
			<IconButton
				color="primary"
				onClick={togglePlay}
				aria-label={playing ? t('player_pause') : t('player_play')}
				sx={{
					width: playSize,
					height: playSize,
					bgcolor: 'var(--rl-accent)',
					color: 'var(--rl-accent-contrast)',
					'&:hover': { bgcolor: 'color-mix(in srgb, var(--rl-accent) 86%, #000000)' }
				}}
			>
				{playing ? <PauseRoundedIcon sx={{ fontSize: iconSize }} /> : <PlayArrowRoundedIcon sx={{ fontSize: iconSize }} />}
			</IconButton>
			<Tooltip title={t('player_next')}>
				<IconButton onClick={() => next()} aria-label={t('player_next')}>
					<SkipNextRoundedIcon sx={{ fontSize: iconSize * 0.8 }} />
				</IconButton>
			</Tooltip>
			{!compact ? (
				<Tooltip title="Repeat">
					<IconButton color={repeatMode === 'off' ? 'default' : 'primary'} onClick={() => setRepeatMode(nextRepeat)} aria-label="Repeat">
						{repeatMode === 'one' ? <RepeatOneRoundedIcon /> : <RepeatRoundedIcon />}
					</IconButton>
				</Tooltip>
			) : null}
		</Stack>
	);
}
