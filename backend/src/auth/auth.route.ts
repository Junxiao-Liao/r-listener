import { Hono } from 'hono';
import type { BackendEnv as Env } from '../app.type';
import type { Db } from '../db';
import { jsonValidator } from '../http/validation';
import { requireSession } from '../middleware/middleware.guard';
import { getClientIp } from '../middleware/request-context';
import { changePasswordInputSchema, signinInputSchema, switchTenantInputSchema } from './auth.dto';
import { createAuthServiceForDb, type AuthService } from './auth.service';
import { clearSessionCookie, setSessionCookie } from './session.cookie';
import type { Id } from '../shared/shared.type';

export type AuthRouteDeps = {
	createAuthService?: (db: Db) => AuthService;
};

export function createAuthRoute(deps: AuthRouteDeps = {}) {
	const serviceFactory = deps.createAuthService ?? createAuthServiceForDb;

	return new Hono<Env>()
		.post('/auth/demo-signin', async (c) => {
			const service = serviceFactory(c.var.db);
			const result = await service.demoSignIn({
				ip: getClientIp(c.req.raw.headers),
				userAgent: c.req.header('User-Agent') ?? null
			});
			setSessionCookie(c, result.sessionToken, result.sessionExpiresAt);
			const { sessionToken: _omit, ...response } = result;
			return c.json(response);
		})
		.post('/auth/signin', jsonValidator(signinInputSchema), async (c) => {
			const body = c.req.valid('json');
			const service = serviceFactory(c.var.db);
			const result = await service.signIn({
				...body,
				ip: getClientIp(c.req.raw.headers),
				userAgent: c.req.header('User-Agent') ?? null
			});
			setSessionCookie(c, result.sessionToken, result.sessionExpiresAt);
			const { sessionToken: _omit, ...response } = result;
			return c.json(response);
		})
		.get('/auth/session', requireSession(), async (c) => {
			const service = serviceFactory(c.var.db);
			return c.json(await service.getCurrentSession({ session: c.var.session }));
		})
		.post('/auth/signout', requireSession(), async (c) => {
			const service = serviceFactory(c.var.db);
			await service.signOut({ sessionTokenHash: c.var.session.sessionTokenHash });
			clearSessionCookie(c);
			return c.body(null, 204);
		})
		.post('/auth/switch-tenant', requireSession(), jsonValidator(switchTenantInputSchema), async (c) => {
			const body = c.req.valid('json');
			const service = serviceFactory(c.var.db);
			return c.json(
				await service.switchTenant({
					session: c.var.session,
					tenantId: body.tenantId as Id<'tenant'>
				})
			);
		})
		.post('/auth/change-password', requireSession(), jsonValidator(changePasswordInputSchema), async (c) => {
			const body = c.req.valid('json');
			const service = serviceFactory(c.var.db);
			await service.changePassword({ session: c.var.session, ...body });
			return c.body(null, 204);
		});
}

export const authRoute = createAuthRoute();
