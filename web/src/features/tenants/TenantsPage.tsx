import { Alert, Box, Card, CardActionArea, CardContent, Chip, Stack, Typography } from '@mui/material';
import WorkspacesRoundedIcon from '@mui/icons-material/WorkspacesRounded';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useSessionQuery } from '../../queries/session';
import { useSwitchTenantMutation } from '../../queries/preferences';

export function TenantsPage() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const session = useSessionQuery();
	const switchTenant = useSwitchTenantMutation();

	if (!session.data) return null;
	return (
		<Stack spacing={3}>
			<Box>
				<Typography variant="h4">{t('tenants_title')}</Typography>
				<Typography color="text.secondary">Choose the workspace whose library and playlists you want to use.</Typography>
			</Box>
			{switchTenant.isError ? <Alert severity="error">{switchTenant.error.message}</Alert> : null}
			<Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 2 }}>
				{session.data.tenants.map((tenant) => {
					const active = tenant.tenantId === session.data.activeTenantId;
					return (
						<Card key={tenant.tenantId} variant={active ? 'elevation' : 'outlined'}>
							<CardActionArea
								disabled={switchTenant.isPending || active}
								onClick={() => void switchTenant.mutateAsync(tenant.tenantId).then(() => navigate('/'))}
								sx={{ p: 1 }}
							>
								<CardContent>
									<WorkspacesRoundedIcon color="primary" sx={{ fontSize: 44, mb: 1 }} />
									<Typography variant="h6">{tenant.tenantName}</Typography>
									<Chip size="small" label={t(`tenants_role_${tenant.role}`)} color={active ? 'primary' : 'default'} />
								</CardContent>
							</CardActionArea>
						</Card>
					);
				})}
			</Box>
		</Stack>
	);
}
