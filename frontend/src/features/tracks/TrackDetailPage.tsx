import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Alert, Box, Button, Card, CardContent, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import LyricsRoundedIcon from '@mui/icons-material/LyricsRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import QueueMusicRoundedIcon from '@mui/icons-material/QueueMusicRounded';
import { useTranslation } from 'react-i18next';
import { QueryState } from '../../components/QueryState';
import { TrackListSkeleton } from '../../components/skeletons';
import { CoverArt } from '../../components/player/CoverArt';
import { formatDuration } from '../../components/player/format';
import { usePlayerStore } from '../../stores/player/player-store';
import { useTrackQuery } from '../../queries/tracks';
import { useSessionQuery } from '../../queries/session';
import { useClearLyricsMutation, useDeleteTrackMutation, useSetLyricsMutation, useUpdateTrackMutation } from '../../queries/trackMutations';

export function TrackDetailPage() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const { trackId = '' } = useParams();
	const session = useSessionQuery();
	const query = useTrackQuery(trackId);
	const update = useUpdateTrackMutation(trackId);
	const deleteTrack = useDeleteTrackMutation(trackId);
	const setLyrics = useSetLyricsMutation(trackId);
	const clearLyrics = useClearLyricsMutation(trackId);
	const playTracks = usePlayerStore((state) => state.playTracks);
	const enqueueTracks = usePlayerStore((state) => state.enqueueTracks);
	const [editOpen, setEditOpen] = useState(false);
	const [lyricsOpen, setLyricsOpen] = useState(false);
	const [deleteOpen, setDeleteOpen] = useState(false);
	const [form, setForm] = useState({ title: '', artistNames: '', album: '', trackNumber: '', genre: '', year: '' });
	const [lyricsText, setLyricsText] = useState('');
	const membership = session.data?.tenants.find((tenant) => tenant.tenantId === session.data?.activeTenantId);
	const role = membership?.role;
	const canEdit = Boolean(session.data?.user.isAdmin || role === 'owner' || role === 'member');

	useEffect(() => {
		if (query.data && editOpen) {
			setForm({
				title: query.data.title,
				artistNames: query.data.artists.map((artist) => artist.name).join(', '),
				album: query.data.album ?? '',
				trackNumber: query.data.trackNumber?.toString() ?? '',
				genre: query.data.genre ?? '',
				year: query.data.year?.toString() ?? ''
			});
		}
	}, [query.data, editOpen]);

	useEffect(() => {
		if (query.data && lyricsOpen) setLyricsText(query.data.lyricsLrc ?? '');
	}, [query.data, lyricsOpen]);

	async function saveEdit() {
		await update.mutateAsync({
			title: form.title.trim(),
			artistNames: form.artistNames.split(',').map((artist) => artist.trim()).filter(Boolean),
			album: form.album.trim() || null,
			trackNumber: form.trackNumber ? Number(form.trackNumber) : null,
			genre: form.genre.trim() || null,
			year: form.year ? Number(form.year) : null
		});
		setEditOpen(false);
	}

	async function saveLyrics() {
		await setLyrics.mutateAsync(lyricsText);
		setLyricsOpen(false);
	}

	return (
		<QueryState isPending={query.isPending} isError={query.isError} error={query.error} data={query.data} loading={<TrackListSkeleton rows={4} />} onRetry={() => void query.refetch()}>
			{(track) => (
				<Stack spacing={4}>
					<Stack direction={{ xs: 'column', md: 'row' }} spacing={3} sx={{ alignItems: { md: 'flex-end' } }}>
						<CoverArt url={track.coverUrl} title={track.title} size={180} />
						<Box sx={{ flex: 1, minWidth: 0 }}>
							<Typography variant="h4">{track.title}</Typography>
							<Typography variant="h6" color="text.secondary">{track.artists.map((artist) => artist.name).join(', ')}</Typography>
							<Typography color="text.secondary">
								{[track.album, track.year, track.genre, formatDuration(track.durationMs)].filter(Boolean).join(' · ')}
							</Typography>
						</Box>
						<Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
							<Button variant="contained" startIcon={<PlayArrowRoundedIcon />} onClick={() => playTracks([track])}>Play</Button>
							<Button startIcon={<QueueMusicRoundedIcon />} onClick={() => enqueueTracks([track])}>{t('queue_add_to_end')}</Button>
							<Button startIcon={<LyricsRoundedIcon />} disabled={!canEdit} onClick={() => setLyricsOpen(true)}>{t('lyrics_title')}</Button>
							<Button startIcon={<EditRoundedIcon />} disabled={!canEdit} onClick={() => setEditOpen(true)}>{t('track_edit')}</Button>
							<Button color="error" startIcon={<DeleteOutlineRoundedIcon />} disabled={!canEdit} onClick={() => setDeleteOpen(true)}>Delete</Button>
						</Stack>
					</Stack>
					<Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 2 }}>
						{[
							['Status', track.status],
							['Format', track.contentType],
							['Size', `${Math.round(track.sizeBytes / 1024 / 1024 * 10) / 10} MB`],
							['Track number', track.trackNumber?.toString() ?? '—'],
							['Lyrics', t(`lyrics_status_${track.lyricsStatus}`)],
							['Updated', new Date(track.updatedAt).toLocaleString()]
						].map(([label, value]) => (
							<Card key={label} variant="outlined">
								<CardContent>
									<Typography variant="caption" color="text.secondary">{label}</Typography>
									<Typography sx={{ fontWeight: 650 }}>{value}</Typography>
								</CardContent>
							</Card>
						))}
					</Box>
					{track.lyricsLrc ? (
						<Card variant="outlined">
							<CardContent>
								<Typography variant="h6" sx={{ mb: 1 }}>{t('lyrics_title')}</Typography>
								<Typography component="pre" sx={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', m: 0, maxHeight: 360, overflow: 'auto' }}>{track.lyricsLrc}</Typography>
							</CardContent>
						</Card>
					) : null}
					<Dialog open={editOpen} onClose={() => setEditOpen(false)} fullWidth maxWidth="sm">
						<DialogTitle>{t('track_edit')}</DialogTitle>
						<DialogContent>
							<Stack spacing={2} sx={{ pt: 1 }}>
								{update.isError ? <Alert severity="error">{update.error.message}</Alert> : null}
								<TextField label="Title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
								<TextField label="Artists, comma separated" value={form.artistNames} onChange={(event) => setForm({ ...form, artistNames: event.target.value })} />
								<TextField label="Album" value={form.album} onChange={(event) => setForm({ ...form, album: event.target.value })} />
								<Stack direction="row" spacing={2}>
									<TextField label="Track number" type="number" value={form.trackNumber} onChange={(event) => setForm({ ...form, trackNumber: event.target.value })} fullWidth />
									<TextField label="Year" type="number" value={form.year} onChange={(event) => setForm({ ...form, year: event.target.value })} fullWidth />
								</Stack>
								<TextField label="Genre" value={form.genre} onChange={(event) => setForm({ ...form, genre: event.target.value })} />
							</Stack>
						</DialogContent>
						<DialogActions>
							<Button onClick={() => setEditOpen(false)}>{t('action_cancel')}</Button>
							<Button variant="contained" disabled={!form.title.trim() || update.isPending} onClick={() => void saveEdit()}>{t('edit_track_save')}</Button>
						</DialogActions>
					</Dialog>
					<Dialog open={lyricsOpen} onClose={() => setLyricsOpen(false)} fullWidth maxWidth="md">
						<DialogTitle>{t('lyrics_title')}</DialogTitle>
						<DialogContent>
							<Stack spacing={2} sx={{ pt: 1 }}>
								{setLyrics.isError || clearLyrics.isError ? <Alert severity="error">{(setLyrics.error ?? clearLyrics.error)?.message}</Alert> : null}
								<TextField value={lyricsText} onChange={(event) => setLyricsText(event.target.value)} multiline minRows={12} fullWidth placeholder="Paste LRC or plain lyrics" />
							</Stack>
						</DialogContent>
						<DialogActions>
							<Button color="error" disabled={!track.lyricsLrc || clearLyrics.isPending} onClick={() => void clearLyrics.mutateAsync().then(() => setLyricsOpen(false))}>Clear</Button>
							<Button onClick={() => setLyricsOpen(false)}>{t('action_cancel')}</Button>
							<Button variant="contained" disabled={!lyricsText.trim() || setLyrics.isPending} onClick={() => void saveLyrics()}>{t('edit_track_save')}</Button>
						</DialogActions>
					</Dialog>
					<Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}>
						<DialogTitle>Delete track?</DialogTitle>
						<DialogContent><Typography color="text.secondary">This removes the track from the library. Playlist memberships are removed too.</Typography></DialogContent>
						<DialogActions>
							<Button onClick={() => setDeleteOpen(false)}>{t('action_cancel')}</Button>
							<Button color="error" variant="contained" disabled={deleteTrack.isPending} onClick={() => void deleteTrack.mutateAsync().then(() => navigate('/library'))}>Delete</Button>
						</DialogActions>
					</Dialog>
				</Stack>
			)}
		</QueryState>
	);
}
