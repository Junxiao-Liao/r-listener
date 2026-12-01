import type { Context } from 'hono';
import { getCookie } from 'hono/cookie';
import type { BackendEnv } from '../app.type';
import { SESSION_COOKIE } from '../auth/session';
import { setSessionCookie } from '../auth/session.cookie';
import type { Id } from '../shared/shared.type';
import { verifyStreamTicket } from './stream-auth';

export async function resolveStreamTenant(
	c: Context<BackendEnv>,
	trackId: Id<'track'>
): Promise<Id<'tenant'> | null> {
	const signedTenantId = c.req.query('tenant') as Id<'tenant'> | undefined;
	const expiresAtSeconds = Number(c.req.query('exp'));
	const signature = c.req.query('signature');
	if (signedTenantId && signature) {
		const valid = await verifyStreamTicket(c.env.SESSION_SECRET, {
			tenantId: signedTenantId,
			trackId,
			expiresAtSeconds,
			signature
		});
		if (valid) return signedTenantId;
	}

	const token = getCookie(c, SESSION_COOKIE);
	if (!token) return null;
	const session = await c.var.middlewareService.validateSession({
		token,
		now: new Date(),
		ip: null,
		userAgent: c.req.header('User-Agent') ?? null
	});
	if (!session?.activeTenantId) return null;
	const { refreshedSessionExpiresAt, ...sessionContext } = session;
	if (refreshedSessionExpiresAt) {
		setSessionCookie(c, token, refreshedSessionExpiresAt);
	}
	const tenantAccess = await c.var.middlewareService.resolveTenantAccess({
		session: sessionContext,
		now: new Date()
	});
	return tenantAccess?.activeTenantId ?? null;
}
