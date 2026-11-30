import { useMemo, useState } from 'react';
import { Alert, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, List, ListItem, ListItemButton, ListItemText, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useAddPlaylistTrackMutation } from '../../queries/playlists';
import { useTracksInfiniteQuery } from '../../queries/tracks';

export function AddMusicDialog({ playlistId, existingTrackIds, open, onClose }: { playlistId: string; existingTrackIds: Set<string>; open: boolean; onClose: () => void }) {
	const { t } = useTranslation();
	const [filter, setFilter] = useState('');
	const [selected, setSelected] = useState<Set<string>>(new Set());
	const [error, setError] = useState<string | null>(null);
	const q = useDebouncedValue(filter.trim());
	const tracksQuery = useTracksInfiniteQuery({ q, sort: 'title:asc', limit: 50 });
	const add = useAddPlaylistTrackMutation(playlistId);
	const tracks = useMemo(() => tracksQuery.data?.pages.flatMap((page) => page.items) ?? [], [tracksQuery.data]);

	async function submit() {
		setError(null);
		try {
			for (const trackId of selected) await add.mutateAsync({ trackId });
			setSelected(new Set());
			onClose();
		} catch (cause) {
			setError(cause instanceof Error ? cause.message : 'Unable to add tracks.');
		}
	}

	return (
		<Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
			<DialogTitle>{t('playlist_add_music_title')}</DialogTitle>
			<DialogContent>
				<TextField fullWidth label={t('playlist_add_music_search')} value={filter} onChange={(event) => setFilter(event.target.value)} sx={{ my: 1 }} />
				{error ? <Alert severity="error" sx={{ mb: 1 }}>{error}</Alert> : null}
				<List sx={{ maxHeight: 420, overflow: 'auto' }}>
					{tracks.map((track) => {
						const existing = existingTrackIds.has(track.id);
						const checked = selected.has(track.id);
						return (
							<ListItem key={track.id} disablePadding>
								<ListItemButton
									disabled={existing}
									onClick={() => setSelected((current) => {
										const next = new Set(current);
										if (next.has(track.id)) next.delete(track.id);
										else next.add(track.id);
										return next;
									})}
								>
									<Checkbox checked={existing || checked} disabled={existing} />
									<ListItemText
										primary={track.title}
										secondary={existing ? t('playlist_add_music_already_added') : track.artists.map((artist) => artist.name).join(', ')}
									/>
								</ListItemButton>
							</ListItem>
						);
					})}
				</List>
			</DialogContent>
			<DialogActions>
				<Button onClick={onClose}>{t('action_cancel')}</Button>
				<Button variant="contained" disabled={selected.size === 0 || add.isPending} onClick={() => void submit()}>
					{t('playlist_add_music_add_selected')} ({selected.size})
				</Button>
			</DialogActions>
		</Dialog>
	);
}
