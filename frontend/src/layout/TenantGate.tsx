import { useState } from 'react';
import { Alert, Box, Button, Card, CircularProgress, List, ListItemButton, ListItemText, Typography } from '@mui/material';
import { useSessionQuery, useSwitchTenantMutation } from '../queries/session';

export function TenantGate() {
	const session = useSessionQuery();
	const switchTenant = useSwitchTenantMutation();
	const [selected, setSelected] = useState<string | null>(null);
	const tenants = session.data?.tenants ?? [];
	const activeTenantId = session.data?.activeTenantId ?? null;

	if (!session.data || activeTenantId) return null;

	return (
		<Box sx={{ minHeight: '70dvh', display: 'grid', placeItems: 'center', p: 2 }}>
			<Card sx={{ width: 'min(520px, 100%)', p: 3 }}>
				<Typography variant="h5" sx={{ mb: 1 }}>Choose a workspace</Typography>
				<Typography color="text.secondary" sx={{ mb: 3 }}>
					Your account can access multiple workspaces. Choose where to listen.
				</Typography>
				{switchTenant.isError ? <Alert severity="error" sx={{ mb: 2 }}>{switchTenant.error.message}</Alert> : null}
				<List disablePadding>
					{tenants.map((tenant) => (
						<ListItemButton
							key={tenant.tenantId}
							selected={selected === tenant.tenantId}
							onClick={() => setSelected(tenant.tenantId)}
							sx={{ mb: 1 }}
						>
							<ListItemText primary={tenant.tenantName} secondary={tenant.role} />
						</ListItemButton>
					))}
				</List>
				<Button
					fullWidth
					variant="contained"
					disabled={!selected || switchTenant.isPending}
					onClick={() => selected && switchTenant.mutate(selected)}
					startIcon={switchTenant.isPending ? <CircularProgress size={18} /> : undefined}
				>
					Continue
				</Button>
			</Card>
		</Box>
	);
}
