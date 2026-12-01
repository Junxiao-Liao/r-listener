import { useState } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Drawer, IconButton, List, ListItemButton, ListItemIcon, ListItemText, Menu, MenuItem, TextField, Typography, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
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
import { CoverArt } from './CoverArt';
import { useCanEditActiveTenant } from '../../hooks/useCanEdit';

export function TrackActionsMenu({ track }: { track: TrackDto }) {
	const { t } = useTranslation();
	const theme = useTheme();
	const mobile = useMediaQuery(theme.breakpoints.down('sm'));
	const [anchor, setAnchor] = useState<HTMLElement | null>(null);
	const [pickerOpen, setPickerOpen] = useState(false);
	const [playlistName, setPlaylistName] = useState('');
	const playlists = usePlaylistsQuery('');
	const canEdit = useCanEditActiveTenant();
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
	const actions = [
		{
			key: 'play',
			icon: PlayArrowRoundedIcon,
			label: t('queue_play_now'),
			select: () => playTracks([track])
		},
		{
			key: 'next',
			icon: SkipNextRoundedIcon,
			label: t('queue_add_play_next'),
			select: () => enqueueTracks([track], 'next')
		},
		{
			key: 'end',
			icon: QueueMusicRoundedIcon,
			label: t('queue_add_to_end'),
			select: () => enqueueTracks([track], 'end')
		},
		...(canEdit ? [{
			key: 'playlist',
			icon: PlaylistAddRoundedIcon,
			label: t('playlist_picker_title'),
			select: () => setPickerOpen(true)
		}] : [])
	];

	return (
		<>
			<IconButton onClick={(event) => setAnchor(event.currentTarget)} aria-label="Track actions">
				<MoreVertRoundedIcon />
			</IconButton>
			{mobile ? (
				<Drawer
					anchor="bottom"
					open={Boolean(anchor)}
					onClose={close}
					sx={{
						'& .MuiDrawer-paper': {
							borderTopLeftRadius: 26,
							borderTopRightRadius: 26,
							pb: 'calc(10px + var(--rl-safe-bottom))',
							pl: 'var(--rl-safe-left)',
							pr: 'var(--rl-safe-right)'
						}
					}}
				>
					<Box sx={{ display: 'grid', placeItems: 'center', pt: 1, pb: 0.5 }}>
						<Box sx={{ width: 42, height: 5, borderRadius: 999, bgcolor: 'action.selected' }} />
					</Box>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2, py: 1.5, minWidth: 0 }}>
						<CoverArt url={track.coverUrl} title={track.title} seed={track.id} size={48} />
						<Box sx={{ minWidth: 0 }}>
							<Typography noWrap sx={{ fontWeight: 760 }}>{track.title}</Typography>
							<Typography variant="body2" color="text.secondary" noWrap>
								{track.artists.map((artist) => artist.name).join(', ') || 'Unknown artist'}
							</Typography>
						</Box>
					</Box>
					<List disablePadding sx={{ px: 0.5 }}>
						{actions.map((action) => {
							const Icon = action.icon;
							return (
								<ListItemButton
									key={action.key}
									onClick={() => {
										action.select();
										close();
									}}
									sx={{ minHeight: 52, borderRadius: 3 }}
								>
									<ListItemIcon><Icon /></ListItemIcon>
									<ListItemText primary={action.label} slotProps={{ primary: { sx: { fontWeight: 680 } } }} />
								</ListItemButton>
							);
						})}
					</List>
				</Drawer>
			) : (
				<Menu anchorEl={anchor} open={Boolean(anchor)} onClose={close}>
					{actions.map((action) => {
						const Icon = action.icon;
						return (
							<MenuItem
								key={action.key}
								onClick={() => {
									action.select();
									close();
								}}
							>
								<ListItemIcon><Icon fontSize="small" /></ListItemIcon>
								{action.label}
							</MenuItem>
						);
					})}
				</Menu>
			)}
			<Dialog
				open={pickerOpen}
				onClose={() => setPickerOpen(false)}
				fullWidth
				maxWidth="xs"
				sx={mobile ? {
					'& .MuiDialog-container': { alignItems: 'flex-end' },
					'& .MuiDialog-paper': {
						m: 0,
						width: '100%',
						maxWidth: '100%',
						borderRadius: '26px 26px 0 0',
						pb: 'var(--rl-safe-bottom)'
					}
				} : undefined}
			>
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
