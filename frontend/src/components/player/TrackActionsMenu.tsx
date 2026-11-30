import { useState } from 'react';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, List, ListItemButton, ListItemIcon, ListItemText, Menu, MenuItem, TextField } from '@mui/material';
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import SkipNextRoundedIcon from '@mui/icons-material/SkipNextRounded';
import QueueMusicRoundedIcon from '@mui/icons-material/QueueMusicRounded';
import PlaylistAddRoundedIcon from '@mui/icons-material/PlaylistAddRounded';
import { useTranslation } from 'react-i18next';
import type { TrackDto } from '../../api/client';
import { usePlayerStore } from '../../stores/player/player-store';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, parseApiResponse } from '../../api/client';
import { usePlaylistsQuery } from '../../queries/playlists';

export function TrackActionsMenu({ track }: { track: TrackDto }) {
	const { t } = useTranslation();
	const [anchor, setAnchor] = useState<HTMLElement | null>(null);
	const [pickerOpen, setPickerOpen] = useState(false);
	const [playlistName, setPlaylistName] = useState('');
	const playlists = usePlaylistsQuery('');
	const queryClient = useQueryClient();
	const addToPlaylist = useMutation({
		mutationFn: async (playlistId: string) => {
			await api.playlists[':id'].tracks.$post({ param: { id: playlistId }, json: { trackId: track.id } }).then((response) => parseApiResponse(response));
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ['playlists'] });
			setPickerOpen(false);
		}
	});
	const createPlaylist = useMutation({
		mutationFn: async (name: string) => {
			const playlist = await api.playlists.$post({ json: { name } }).then((response) => parseApiResponse<{ id: string }>(response));
			await api.playlists[':id'].tracks.$post({ param: { id: playlist.id }, json: { trackId: track.id } }).then((response) => parseApiResponse(response));
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ['playlists'] });
			setPlaylistName('');
			setPickerOpen(false);
		}
	});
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
				<MenuItem onClick={() => { setPickerOpen(true); close(); }}>
					<ListItemIcon><PlaylistAddRoundedIcon fontSize="small" /></ListItemIcon>
					{t('playlist_picker_title')}
				</MenuItem>
			</Menu>
			<Dialog open={pickerOpen} onClose={() => setPickerOpen(false)} fullWidth maxWidth="xs">
				<DialogTitle>{t('playlist_picker_title')}</DialogTitle>
				<DialogContent>
					<List disablePadding sx={{ maxHeight: 320, overflow: 'auto' }}>
						{(playlists.data?.items ?? []).map((playlist) => (
							<ListItemButton key={playlist.id} disabled={addToPlaylist.isPending} onClick={() => addToPlaylist.mutate(playlist.id)}>
								<ListItemText primary={playlist.name} secondary={t('playlists_track_count', { count: playlist.trackCount })} />
							</ListItemButton>
						))}
					</List>
					<TextField fullWidth size="small" label={t('playlist_field_name')} value={playlistName} onChange={(event) => setPlaylistName(event.target.value)} sx={{ mt: 2 }} />
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setPickerOpen(false)}>{t('action_cancel')}</Button>
					<Button variant="contained" disabled={!playlistName.trim() || createPlaylist.isPending} onClick={() => createPlaylist.mutate(playlistName.trim())}>{t('playlist_picker_create')}</Button>
				</DialogActions>
			</Dialog>
		</>
	);
}
