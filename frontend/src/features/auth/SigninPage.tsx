import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Alert, Box, Button, Card, CircularProgress, Container, Divider, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { BrandMark } from '../../brand/BrandMark';
import { isApiError } from '../../api/client';
import { useDemoSigninMutation, useSigninMutation } from '../../queries/auth';
import { useSessionQuery } from '../../queries/session';

function signinErrorKey(error: unknown): string {
	if (!isApiError(error)) return 'signin_error_invalid';
	if (error.code === 'account_disabled') return 'signin_error_disabled';
	if (error.code === 'rate_limited') return 'signin_error_rate_limited';
	if (error.code === 'not_found') return 'signin_error_demo_not_found';
	return 'signin_error_invalid';
}

export function SigninPage() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const location = useLocation();
	const session = useSessionQuery();
	const signin = useSigninMutation();
	const demoSignin = useDemoSigninMutation();
	const [username, setUsername] = useState('');
	const [password, setPassword] = useState('');
	const from = typeof location.state === 'object' && location.state && 'from' in location.state
		? String(location.state.from)
		: '/';

	useEffect(() => {
		if (session.data) navigate(from, { replace: true });
	}, [session.data, navigate, from]);

	async function submit(event: FormEvent) {
		event.preventDefault();
		const result = await signin.mutateAsync({ username: username.trim(), password });
		if (result) navigate(from, { replace: true });
	}

	async function submitDemo() {
		const result = await demoSignin.mutateAsync();
		if (result) navigate(from, { replace: true });
	}

	const pending = signin.isPending || demoSignin.isPending;
	const error = signin.error ?? demoSignin.error;

	return (
		<Box sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', p: 2, bgcolor: 'background.default', backgroundImage: 'radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--rl-accent) 10%, transparent) 0%, transparent 34rem)' }}>
			<Container maxWidth="sm">
				<Card sx={{ p: { xs: 3, sm: 5 }, borderRadius: 4 }}>
					<Stack spacing={4}>
						<Stack spacing={1.5} sx={{ alignItems: 'center', textAlign: 'center' }}>
							<BrandMark color="primary" sx={{ fontSize: 72 }} />
							<Typography variant="h4">{t('signin_title')}</Typography>
							<Typography color="text.secondary">{t('signin_tagline')}</Typography>
						</Stack>
						{error ? <Alert severity="error">{t(signinErrorKey(error))}</Alert> : null}
						<Box component="form" onSubmit={(event) => void submit(event)}>
							<Stack spacing={2}>
								<TextField
									label={t('auth_username')}
									value={username}
									onChange={(event) => setUsername(event.target.value)}
									autoComplete="username"
									autoFocus
									required
									fullWidth
								/>
								<TextField
									label={t('auth_password')}
									type="password"
									value={password}
									onChange={(event) => setPassword(event.target.value)}
									autoComplete="current-password"
									required
									fullWidth
								/>
								<Button
									type="submit"
									variant="contained"
									size="large"
									disabled={pending || !username.trim() || !password}
									startIcon={signin.isPending ? <CircularProgress size={18} color="inherit" /> : undefined}
								>
									{t('signin_submit')}
								</Button>
							</Stack>
						</Box>
						<Divider />
						<Button
							variant="outlined"
							onClick={() => void submitDemo()}
							disabled={pending}
							startIcon={demoSignin.isPending ? <CircularProgress size={18} /> : undefined}
						>
							{demoSignin.isPending ? t('signin_demo_loading') : t('signin_demo_button')}
						</Button>
					</Stack>
				</Card>
			</Container>
		</Box>
	);
}
