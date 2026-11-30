import { useEffect, useState } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { PlaylistDto } from '../../api/client';
import { useCreatePlaylistMutation, useUpdatePlaylistMutation } from '../../queries/playlists';

export function PlaylistFormDialog({ playlist, open, onClose }: { playlist?: PlaylistDto | undefined; open: boolean; onClose: () => void }) {
	const { t } = useTranslation();
	const create = useCreatePlaylistMutation();
	const update = useUpdatePlaylistMutation(playlist?.id ?? '');
	const [name, setName] = useState('');
	const [description, setDescription] = useState('');

	useEffect(() => {
		if (open) {
			setName(playlist?.name ?? '');
			setDescription(playlist?.description ?? '');
		}
	}, [open, playlist]);

	const mutation = playlist ? update : create;
	const error = mutation.error;

	async function submit() {
		const input = { name: name.trim(), description: description.trim() || null };
		if (playlist) await update.mutateAsync(input);
		else await create.mutateAsync(input);
		onClose();
	}

	return (
		<Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
			<DialogTitle>{playlist ? t('playlist_edit_title') : t('playlist_create_title')}</DialogTitle>
			<DialogContent>
				<Stack spacing={2} sx={{ pt: 1 }}>
					{mutation.isError ? <Alert severity="error">{error instanceof Error ? error.message : 'Unable to save playlist.'}</Alert> : null}
					<TextField label={t('playlist_field_name')} value={name} onChange={(event) => setName(event.target.value)} required fullWidth autoFocus />
					<TextField label={t('playlist_field_description_optional')} value={description} onChange={(event) => setDescription(event.target.value)} multiline minRows={3} fullWidth />
				</Stack>
			</DialogContent>
			<DialogActions>
				<Button onClick={onClose}>{t('playlist_create_cancel')}</Button>
				<Button variant="contained" disabled={!name.trim() || mutation.isPending} onClick={() => void submit()}>
					{playlist ? t('playlist_edit_save') : t('playlist_create_save')}
				</Button>
			</DialogActions>
		</Dialog>
	);
}
