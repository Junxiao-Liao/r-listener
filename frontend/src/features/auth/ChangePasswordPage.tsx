import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Alert, Box, Button, Card, CircularProgress, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { isApiError } from '../../api/client';
import { useChangePasswordMutation } from '../../queries/auth';

function meetsPolicy(password: string) {
	const classes = [
		/[a-z]/.test(password),
		/[A-Z]/.test(password),
		/[0-9]/.test(password),
		/[^A-Za-z0-9]/.test(password)
	].filter(Boolean).length;
	return password.length >= 12 && classes >= 3;
}

export function ChangePasswordPage() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const mutation = useChangePasswordMutation();
	const [currentPassword, setCurrentPassword] = useState('');
	const [newPassword, setNewPassword] = useState('');
	const [confirmPassword, setConfirmPassword] = useState('');
	const [success, setSuccess] = useState(false);
	const mismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;
	const weak = newPassword.length > 0 && !meetsPolicy(newPassword);

	async function submit(event: FormEvent) {
		event.preventDefault();
		if (newPassword !== confirmPassword || !meetsPolicy(newPassword)) return;
		await mutation.mutateAsync({ currentPassword, newPassword });
		setSuccess(true);
		setTimeout(() => navigate('/settings'), 1200);
	}

	const errorMessage = isApiError(mutation.error) && mutation.error.code === 'invalid_credentials'
		? t('change_password_error_current')
		: mutation.error instanceof Error
			? mutation.error.message
			: null;

	return (
		<Box sx={{ maxWidth: 560, mx: 'auto' }}>
			<Typography variant="h4" sx={{ mb: 3 }}>{t('change_password_title')}</Typography>
			<Card sx={{ p: 3 }}>
				{success ? <Alert severity="success" sx={{ mb: 2 }}>{t('change_password_success')}</Alert> : null}
				{mutation.isError ? <Alert severity="error" sx={{ mb: 2 }}>{errorMessage}</Alert> : null}
				<Box component="form" onSubmit={(event) => void submit(event)}>
					<Stack spacing={2.5}>
						<TextField
							label={t('change_password_current')}
							type="password"
							value={currentPassword}
							onChange={(event) => setCurrentPassword(event.target.value)}
							autoComplete="current-password"
							required
							fullWidth
						/>
						<TextField
							label={t('change_password_new')}
							type="password"
							value={newPassword}
							onChange={(event) => setNewPassword(event.target.value)}
							autoComplete="new-password"
							helperText={weak ? t('change_password_error_weak') : t('change_password_strength_hint')}
							error={weak}
							required
							fullWidth
						/>
						<TextField
							label={t('change_password_confirm')}
							type="password"
							value={confirmPassword}
							onChange={(event) => setConfirmPassword(event.target.value)}
							autoComplete="new-password"
							helperText={mismatch ? t('change_password_error_mismatch') : ' '}
							error={mismatch}
							required
							fullWidth
						/>
						<Button
							type="submit"
							variant="contained"
							disabled={mutation.isPending || !currentPassword || !newPassword || !confirmPassword || mismatch || weak}
							startIcon={mutation.isPending ? <CircularProgress size={18} color="inherit" /> : undefined}
						>
							{t('change_password_save')}
						</Button>
					</Stack>
				</Box>
			</Card>
		</Box>
	);
}
