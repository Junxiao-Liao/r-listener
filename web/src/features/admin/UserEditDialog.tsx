import { useEffect, useState } from 'react';
import { Alert, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Stack, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { InferResponseType } from 'hono/client';
import { api } from '../../api/client';
import { useAdminUpdateUserMutation } from '../../queries/admin';

type AdminUser = InferResponseType<typeof api.admin.users.$get, 200>['items'][number];

export function UserEditDialog({ user, open, onClose }: { user: AdminUser | null; open: boolean; onClose: () => void }) {
	const { t } = useTranslation();
	const update = useAdminUpdateUserMutation();
	const [username, setUsername] = useState('');
	const [isAdmin, setIsAdmin] = useState(false);
	const [isActive, setIsActive] = useState(true);

	useEffect(() => {
		if (open && user) {
			setUsername(user.username);
			setIsAdmin(user.isAdmin);
			setIsActive(user.isActive);
		}
	}, [open, user]);

	async function save() {
		if (!user) return;
		await update.mutateAsync({ id: user.id, username: username.trim(), isAdmin, isActive });
		onClose();
	}

	return (
		<Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
			<DialogTitle>{t('admin_user_detail')}</DialogTitle>
			<DialogContent>
				<Stack spacing={2} sx={{ pt: 1 }}>
					{update.isError ? <Alert severity="error">{update.error.message}</Alert> : null}
					<TextField label={t('settings_username')} value={username} onChange={(event) => setUsername(event.target.value)} fullWidth />
					<FormControlLabel control={<Checkbox checked={isAdmin} onChange={(event) => setIsAdmin(event.target.checked)} />} label="Platform admin" />
					<FormControlLabel control={<Checkbox checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />} label={t('admin_user_status_active')} />
				</Stack>
			</DialogContent>
			<DialogActions>
				<Button onClick={onClose}>{t('action_cancel')}</Button>
				<Button variant="contained" disabled={!username.trim() || update.isPending || !user} onClick={() => void save()}>{t('admin_save')}</Button>
			</DialogActions>
		</Dialog>
	);
}
