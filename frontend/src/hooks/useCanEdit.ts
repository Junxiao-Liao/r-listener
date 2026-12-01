import { useSessionQuery } from '../queries/session';

export function useActiveTenantAccess() {
	const session = useSessionQuery();
	const membership = session.data?.tenants.find((tenant) => tenant.tenantId === session.data.activeTenantId);
	return { session, membership };
}

export function useCanEditActiveTenant() {
	const { session, membership } = useActiveTenantAccess();
	return Boolean(session.data?.user.isAdmin || membership?.role === 'owner' || membership?.role === 'member');
}
