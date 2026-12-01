import { useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, LinearProgress, Stack, TextField, Typography } from '@mui/material';
import CloudUploadRoundedIcon from '@mui/icons-material/CloudUploadRounded';
import MusicNoteRoundedIcon from '@mui/icons-material/MusicNoteRounded';
import { useTranslation } from 'react-i18next';
import { useUploadTrackMutation } from '../../queries/uploads';
import { useSessionQuery } from '../../queries/session';

type UploadEntry = {
	id: string;
	file: File;
	title: string;
	artistNames: string;
	album: string;
	status: 'queued' | 'uploading' | 'done' | 'error';
	error?: string;
};

const acceptedTypes = new Set(['audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/flac', 'audio/wav']);

function audioDurationMs(file: File): Promise<number | undefined> {
	return new Promise((resolve) => {
		const url = URL.createObjectURL(file);
		const audio = new Audio();
		const finish = (value: number | undefined) => {
			URL.revokeObjectURL(url);
			resolve(value);
		};
		audio.preload = 'metadata';
		audio.onloadedmetadata = () => finish(Number.isFinite(audio.duration) && audio.duration > 0 ? Math.round(audio.duration * 1000) : undefined);
		audio.onerror = () => finish(undefined);
		setTimeout(() => finish(undefined), 5000);
		audio.src = url;
	});
}

export function UploadPage() {
	const { t } = useTranslation();
	const inputRef = useRef<HTMLInputElement | null>(null);
	const upload = useUploadTrackMutation();
	const session = useSessionQuery();
	const activeTenant = session.data?.tenants.find((tenant) => tenant.tenantId === session.data.activeTenantId);
	const canEdit = Boolean(session.data?.user.isAdmin || activeTenant?.role === 'owner' || activeTenant?.role === 'member');
	const [entries, setEntries] = useState<UploadEntry[]>([]);
	const [dragging, setDragging] = useState(false);
	const [running, setRunning] = useState(false);
	const progress = useMemo(() => entries.length === 0 ? 0 : entries.filter((entry) => entry.status === 'done').length / entries.length * 100, [entries]);

	function addFiles(files: FileList | File[]) {
		const additions = Array.from(files).filter((file) => acceptedTypes.has(file.type) || /\.(mp3|m4a|aac|flac|wav)$/i.test(file.name));
		setEntries((current) => [
			...current,
			...additions.map((file) => ({
				id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
				file,
				title: file.name.replace(/\.[^.]+$/, ''),
				artistNames: '',
				album: '',
				status: 'queued' as const
			}))
		]);
	}

	function updateEntry(id: string, patch: Partial<UploadEntry>) {
		setEntries((current) => current.map((entry) => entry.id === id ? { ...entry, ...patch } : entry));
	}

	async function startUpload() {
		setRunning(true);
		for (const entry of entries.filter((item) => item.status === 'queued' || item.status === 'error')) {
			updateEntry(entry.id, { status: 'uploading', error: undefined });
			try {
				const durationMs = await audioDurationMs(entry.file);
				await upload.mutateAsync({
					file: entry.file,
					title: entry.title.trim() || undefined,
					artistNames: entry.artistNames.split(',').map((artist) => artist.trim()).filter(Boolean),
					album: entry.album.trim() || undefined,
					durationMs
				});
				updateEntry(entry.id, { status: 'done' });
			} catch (cause) {
				updateEntry(entry.id, { status: 'error', error: cause instanceof Error ? cause.message : 'Upload failed.' });
			}
		}
		setRunning(false);
	}

	return (
		<Stack spacing={3}>
			<Box>
				<Typography variant="h4">{t('upload_title')}</Typography>
				<Typography color="text.secondary">Add audio files to this workspace. Metadata can be adjusted before upload.</Typography>
			</Box>
			{canEdit ? null : <Alert severity="info">{t('upload_viewer_blocked')}</Alert>}
			<input ref={inputRef} type="file" accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/flac,audio/wav,.mp3,.m4a,.aac,.flac,.wav" multiple hidden onChange={(event) => { if (event.target.files) addFiles(event.target.files); event.target.value = ''; }} />
			<Card
				aria-hidden={!canEdit}
				onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
				onDragLeave={() => setDragging(false)}
				onDrop={(event) => { event.preventDefault(); setDragging(false); addFiles(event.dataTransfer.files); }}
				sx={{ border: 2, borderStyle: 'dashed', borderColor: dragging ? 'primary.main' : 'divider', bgcolor: dragging ? 'action.hover' : 'background.paper', opacity: canEdit ? 1 : 0.55, pointerEvents: canEdit ? 'auto' : 'none' }}
			>
				<CardContent sx={{ py: 7, textAlign: 'center' }}>
					<CloudUploadRoundedIcon color="primary" sx={{ fontSize: 58, mb: 1 }} />
					<Typography variant="h6">{t('upload_drop_zone_primary')}</Typography>
					<Typography color="text.secondary" sx={{ mb: 2 }}>{t('upload_drop_zone_secondary')}</Typography>
					<Button variant="outlined" onClick={() => inputRef.current?.click()}>{t('upload_choose_files')}</Button>
				</CardContent>
			</Card>
			{entries.length > 0 ? (
				<Stack spacing={2}>
					<Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
						<Button variant="contained" disabled={running || entries.every((entry) => entry.status === 'done')} onClick={() => void startUpload()}>
							{running ? t('upload_progress_uploading') : t('upload_review_start', { count: entries.filter((entry) => entry.status !== 'done').length })}
						</Button>
						<Button disabled={running} onClick={() => setEntries([])}>{t('admin_clear')}</Button>
						<LinearProgress variant="determinate" value={progress} sx={{ flex: '1 1 160px', minWidth: 140 }} />
					</Box>
					{entries.map((entry) => (
						<Card key={entry.id} variant="outlined">
							<CardContent>
								<Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'center' } }}>
									<MusicNoteRoundedIcon color={entry.status === 'done' ? 'success' : entry.status === 'error' ? 'error' : 'primary'} />
									<Box sx={{ flex: 1, minWidth: 0 }}>
										<Typography noWrap sx={{ fontWeight: 650 }}>{entry.file.name}</Typography>
										<Typography variant="caption" color="text.secondary">{Math.round(entry.file.size / 1024 / 1024 * 10) / 10} MB · {entry.status}</Typography>
										{entry.error ? <Alert severity="error" sx={{ mt: 1 }}>{entry.error}</Alert> : null}
									</Box>
									<TextField label={t('track_field_title')} value={entry.title} disabled={entry.status === 'done' || running} onChange={(event) => updateEntry(entry.id, { title: event.target.value })} sx={{ width: { xs: '100%', md: 220 } }} />
									<TextField label={t('track_field_artist')} value={entry.artistNames} disabled={entry.status === 'done' || running} onChange={(event) => updateEntry(entry.id, { artistNames: event.target.value })} sx={{ width: { xs: '100%', md: 220 } }} />
									<TextField label={t('track_field_album')} value={entry.album} disabled={entry.status === 'done' || running} onChange={(event) => updateEntry(entry.id, { album: event.target.value })} sx={{ width: { xs: '100%', md: 180 } }} />
								</Stack>
							</CardContent>
						</Card>
					))}
				</Stack>
			) : null}
		</Stack>
	);
}
