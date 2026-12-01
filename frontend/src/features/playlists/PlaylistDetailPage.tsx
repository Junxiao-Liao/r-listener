import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, IconButton, List, ListItem, ListItemButton, ListItemText, Stack, Typography } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import DragIndicatorRoundedIcon from '@mui/icons-material/DragIndicatorRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import { PlaylistArtwork } from '../../components/media/PlaylistArtwork';
import { MediaHero } from '../../components/media/MediaHero';
import { BackButton } from '../../components/navigation/BackButton';
import { useTranslation } from 'react-i18next';
import { QueryState } from '../../components/QueryState';
import { TrackListSkeleton } from '../../components/skeletons';
import { CoverArt } from '../../components/player/CoverArt';
import { formatDuration } from '../../components/player/format';
import { usePlayerStore } from '../../stores/player/player-store';
import { useDeletePlaylistMutation, useMovePlaylistTrackMutation, usePlaylistQuery, usePlaylistTracksQuery, useRemovePlaylistTrackMutation } from '../../queries/playlists';
import { PlaylistFormDialog } from './PlaylistFormDialog';
import { AddMusicDialog } from './AddMusicDialog';
import { useCanEditActiveTenant } from '../../hooks/useCanEdit';

export function PlaylistDetailPage() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const { playlistId = '' } = useParams();
	const playlist = usePlaylistQuery(playlistId);
	const tracks = usePlaylistTracksQuery(playlistId);
	const remove = useRemovePlaylistTrackMutation(playlistId);
	const move = useMovePlaylistTrackMutation(playlistId);
	const deletePlaylist = useDeletePlaylistMutation(playlistId);
	const playTracks = usePlayerStore((state) => state.playTracks);
	const canEdit = useCanEditActiveTenant();
	const [editOpen, setEditOpen] = useState(false);
	const [addOpen, setAddOpen] = useState(false);
	const [deleteOpen, setDeleteOpen] = useState(false);
	const [dragTrackId, setDragTrackId] = useState<string | null>(null);
	const [overTrackId, setOverTrackId] = useState<string | null>(null);
	const items = useMemo(() => tracks.data?.items ?? [], [tracks.data]);
	const trackIds = useMemo(() => new Set(items.map((item) => item.trackId)), [items]);
	const playableTracks = items.map((item) => item.track);

	function drop(targetTrackId: string) {
		if (!dragTrackId || dragTrackId === targetTrackId) return;
		const targetIndex = items.findIndex((item) => item.trackId === targetTrackId);
		if (targetIndex >= 0) move.mutate({ trackId: dragTrackId, position: targetIndex + 1 });
		setDragTrackId(null);
		setOverTrackId(null);
	}

	return (
		<Stack spacing={{ xs: 2.5, md: 4 }}>
			<BackButton fallback="/playlists" />
			<QueryState isPending={playlist.isPending} isError={playlist.isError} error={playlist.error} data={playlist.data} loading={<TrackListSkeleton rows={2} />} onRetry={() => void playlist.refetch()}>
				{(detail) => (
					<MediaHero
						accentSeed={detail.id}
						accentKind="playlist"
						artwork={<PlaylistArtwork id={detail.id} name={detail.name} size={132} mobileSize={96} />}
						title={detail.name}
						description={detail.description}
						meta={`${t('playlists_track_count', { count: detail.trackCount })} · ${t('playlist_detail_total_duration', { duration: formatDuration(detail.totalDurationMs) })}`}
						actions={(
							<>
								<Button variant="contained" startIcon={<PlayArrowRoundedIcon />} disabled={playableTracks.length === 0} onClick={() => playTracks(playableTracks)}>{t('playlist_detail_play')}</Button>
								{canEdit ? <Button startIcon={<AddRoundedIcon />} onClick={() => setAddOpen(true)}>{t('playlist_detail_add_music')}</Button> : null}
								{canEdit ? <Button startIcon={<EditRoundedIcon />} onClick={() => setEditOpen(true)}>{t('playlist_detail_edit')}</Button> : null}
								{canEdit ? <Button color="error" startIcon={<DeleteOutlineRoundedIcon />} onClick={() => setDeleteOpen(true)}>{t('playlist_edit_delete')}</Button> : null}
							</>
						)}
					/>
				)}
			</QueryState>
			<QueryState isPending={tracks.isPending} isError={tracks.isError} error={tracks.error} data={items} loading={<TrackListSkeleton rows={7} />} empty={items.length === 0} emptyState={<Alert severity="info">{t('playlist_detail_empty')}</Alert>} onRetry={() => void tracks.refetch()}>
				{(list) => (
					<Box>
						{canEdit ? <Typography variant="body2" color="text.secondary" sx={{ mb: 1, display: { xs: 'none', sm: 'block' } }}>{t('playlist_reorder_hint')}</Typography> : null}
						<List disablePadding>
							{list.map((item, index) => (
								<Box key={item.trackId}>
									<ListItem
										disablePadding
										draggable={canEdit}
										onDragStart={() => setDragTrackId(item.trackId)}
										onDragOver={(event) => {
											event.preventDefault();
											if (canEdit) setOverTrackId(item.trackId);
										}}
										onDragLeave={() => setOverTrackId((value) => (value === item.trackId ? null : value))}
										onDrop={(event) => { event.preventDefault(); if (canEdit) drop(item.trackId); }}
										onDragEnd={() => {
											setDragTrackId(null);
											setOverTrackId(null);
										}}
										sx={{
											borderRadius: 3,
											bgcolor: dragTrackId === item.trackId ? 'action.selected' : overTrackId === item.trackId && dragTrackId !== item.trackId ? 'action.hover' : undefined,
											boxShadow: overTrackId === item.trackId && dragTrackId !== item.trackId ? 'inset 0 2px 0 var(--rl-accent)' : 'none',
											opacity: dragTrackId === item.trackId ? 0.58 : 1,
											transition: 'background-color 130ms ease, box-shadow 130ms ease, opacity 130ms ease'
										}}
										secondaryAction={canEdit ? (
											<IconButton edge="end" onClick={() => remove.mutate(item.trackId)} aria-label={t('playlist_track_remove')}>
												<DeleteOutlineRoundedIcon />
											</IconButton>
										) : undefined}
									>
										<ListItemButton onClick={() => playTracks(playableTracks, index)} sx={{ py: { xs: 1, sm: 1.5 }, pr: { xs: 6, sm: 8 }, alignItems: 'center' }}>
											{canEdit ? <DragIndicatorRoundedIcon color="disabled" sx={{ mr: 1, cursor: 'grab', opacity: { xs: 0.72, sm: 0 }, transition: 'opacity 130ms ease', '@media (hover: none)': { opacity: 0.72 }, '.MuiListItem-root:hover &, .MuiListItem-root:focus-within &': { opacity: 0.72 } }} /> : null}
											<CoverArt url={item.track.coverUrl} title={item.track.title} seed={item.track.id} size={46} />
											<ListItemText
												sx={{ ml: 1.5, minWidth: 0 }}
												primary={item.track.title}
												secondary={`${item.track.artists.map((artist) => artist.name).join(', ')} · ${formatDuration(item.track.durationMs)}`}
												slotProps={{ primary: { noWrap: true }, secondary: { noWrap: true } }}
											/>
											<Typography variant="body2" color="text.secondary" className="rl-numeric" sx={{ display: { xs: 'none', sm: 'block' }, flexShrink: 0 }}>{index + 1}</Typography>
										</ListItemButton>
									</ListItem>
									{index < list.length - 1 ? <Divider variant="inset" component="li" /> : null}
								</Box>
							))}
						</List>
					</Box>
				)}
			</QueryState>
			{playlist.data ? <PlaylistFormDialog playlist={playlist.data} open={editOpen} onClose={() => setEditOpen(false)} /> : null}
			<AddMusicDialog playlistId={playlistId} existingTrackIds={trackIds} open={addOpen} onClose={() => setAddOpen(false)} />
			<Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}>
				<DialogTitle>{t('playlist_edit_delete_confirm')}</DialogTitle>
				<DialogContent><Typography color="text.secondary">{t('playlist_edit_delete_confirm_body')}</Typography></DialogContent>
				<DialogActions>
					<Button onClick={() => setDeleteOpen(false)}>{t('playlist_edit_delete_no')}</Button>
					<Button color="error" variant="contained" disabled={deletePlaylist.isPending} onClick={() => void deletePlaylist.mutateAsync().then(() => navigate('/playlists'))}>{t('playlist_edit_delete_yes')}</Button>
				</DialogActions>
			</Dialog>
		</Stack>
	);
}
