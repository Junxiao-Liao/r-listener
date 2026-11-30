import { useState } from 'react';
import { IconButton, ListItemIcon, Menu, MenuItem } from '@mui/material';
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import SkipNextRoundedIcon from '@mui/icons-material/SkipNextRounded';
import QueueMusicRoundedIcon from '@mui/icons-material/QueueMusicRounded';
import { useTranslation } from 'react-i18next';
import type { TrackDto } from '../../api/client';
import { usePlayerStore } from '../../stores/player/player-store';

export function TrackActionsMenu({ track }: { track: TrackDto }) {
	const { t } = useTranslation();
	const [anchor, setAnchor] = useState<HTMLElement | null>(null);
	const playTracks = usePlayerStore((state) => state.playTracks);
	const enqueueTracks = usePlayerStore((state) => state.enqueueTracks);
	const close = () => setAnchor(null);

	return (
		<>
			<IconButton onClick={(event) => setAnchor(event.currentTarget)} aria-label="Track actions">
				<MoreVertRoundedIcon />
			</IconButton>
			<Menu anchorEl={anchor} open={Boolean(anchor)} onClose={close}>
				<MenuItem onClick={() => { playTracks([track]); close(); }}>
					<ListItemIcon><PlayArrowRoundedIcon fontSize="small" /></ListItemIcon>
					{t('queue_play_now')}
				</MenuItem>
				<MenuItem onClick={() => { enqueueTracks([track], 'next'); close(); }}>
					<ListItemIcon><SkipNextRoundedIcon fontSize="small" /></ListItemIcon>
					{t('queue_add_play_next')}
				</MenuItem>
				<MenuItem onClick={() => { enqueueTracks([track], 'end'); close(); }}>
					<ListItemIcon><QueueMusicRoundedIcon fontSize="small" /></ListItemIcon>
					{t('queue_add_to_end')}
				</MenuItem>
			</Menu>
		</>
	);
}
