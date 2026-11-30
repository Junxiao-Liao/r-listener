import { Hono } from 'hono';
import type { BackendEnv as Env } from '../app.type';
import type { Db } from '../db';
import { jsonValidator, queryValidator } from '../http/validation';
import { requireAdmin, requireSession } from '../middleware/middleware.guard';
import type { Id } from '../shared/shared.type';
import {
	adminCreateMembershipSchema,
	adminCreateTenantSchema,
	adminCreateUserSchema,
	adminListQuerySchema,
	adminResetPasswordSchema,
	adminUpdateMembershipSchema,
	adminUpdateTenantSchema,
	adminUpdateUserSchema,
	adminUserListQuerySchema
} from './admin.dto';
import { adminHardDeleteTracksSchema, adminTrackListQuerySchema } from './admin.tracks.dto';
import { createAdminTracksServiceForDb, type AdminTracksService } from './admin.tracks.service';
import { createAdminServiceForDb, type AdminService } from './admin.service';

export type AdminRouteDeps = {
	createAdminService?: (db: Db) => AdminService;
	createAdminTracksService?: (db: Db, r2: R2Bucket) => AdminTracksService;
};

export function createAdminRoute(deps: AdminRouteDeps = {}) {
	const serviceFactory = deps.createAdminService ?? createAdminServiceForDb;
	const tracksServiceFactory = deps.createAdminTracksService ?? createAdminTracksServiceForDb;
	const guards = [requireSession(), requireAdmin()] as const;

	return new Hono<Env>()
		.get('/admin/users', ...guards, queryValidator(adminUserListQuerySchema), async (c) => {
			const query = c.req.valid('query');
			return c.json(
				await serviceFactory(c.var.db).listUsers({
					...query,
					excludeUserId: query.excludeUserId as Id<'user'> | undefined,
					excludeTenantId: query.excludeTenantId as Id<'tenant'> | undefined
				})
			);
		})
		.post('/admin/users', ...guards, jsonValidator(adminCreateUserSchema), async (c) => {
			const body = c.req.valid('json');
			return c.json(
				await serviceFactory(c.var.db).createUser({
					actor: c.var.session.user,
					body: {
						...body,
						initialMembership: body.initialMembership
							? { ...body.initialMembership, tenantId: body.initialMembership.tenantId as Id<'tenant'> }
							: undefined
					}
				}),
				201
			);
		})
		.get('/admin/users/:id', ...guards, async (c) =>
			c.json(await serviceFactory(c.var.db).getUser(c.req.param('id') as Id<'user'>))
		)
		.patch('/admin/users/:id', ...guards, jsonValidator(adminUpdateUserSchema), async (c) =>
			c.json(
				await serviceFactory(c.var.db).updateUser({
					actor: c.var.session.user,
					userId: c.req.param('id') as Id<'user'>,
					body: c.req.valid('json')
				})
			)
		)
		.post('/admin/users/:id/reset-password', ...guards, jsonValidator(adminResetPasswordSchema), async (c) => {
			await serviceFactory(c.var.db).resetPassword({
				actor: c.var.session.user,
				userId: c.req.param('id') as Id<'user'>,
				body: c.req.valid('json')
			});
			return c.body(null, 204);
		})
		.delete('/admin/users/:id', ...guards, async (c) => {
			await serviceFactory(c.var.db).deleteUser({
				actor: c.var.session.user,
				userId: c.req.param('id') as Id<'user'>
			});
			return c.body(null, 204);
		})
		.get('/admin/tenants', ...guards, queryValidator(adminListQuerySchema), async (c) => {
			const query = c.req.valid('query');
			return c.json(
				await serviceFactory(c.var.db).listTenants({
					...query,
					excludeUserId: query.excludeUserId as Id<'user'> | undefined
				})
			);
		})
		.post('/admin/tenants', ...guards, jsonValidator(adminCreateTenantSchema), async (c) => {
			const body = c.req.valid('json');
			return c.json(
				await serviceFactory(c.var.db).createTenant({
					actor: c.var.session.user,
					body: { ...body, ownerUserId: body.ownerUserId as Id<'user'> }
				}),
				201
			);
		})
		.get('/admin/tenants/:id', ...guards, async (c) =>
			c.json(await serviceFactory(c.var.db).getTenant(c.req.param('id') as Id<'tenant'>))
		)
		.patch('/admin/tenants/:id', ...guards, jsonValidator(adminUpdateTenantSchema), async (c) =>
			c.json(
				await serviceFactory(c.var.db).updateTenant({
					actor: c.var.session.user,
					tenantId: c.req.param('id') as Id<'tenant'>,
					body: c.req.valid('json')
				})
			)
		)
		.delete('/admin/tenants/:id', ...guards, async (c) => {
			await serviceFactory(c.var.db).deleteTenant({
				actor: c.var.session.user,
				tenantId: c.req.param('id') as Id<'tenant'>
			});
			return c.body(null, 204);
		})
		.get('/admin/tenants/:id/members', ...guards, queryValidator(adminListQuerySchema), async (c) => {
			const query = c.req.valid('query');
			return c.json(
				await serviceFactory(c.var.db).listTenantMembers({
					tenantId: c.req.param('id') as Id<'tenant'>,
					limit: query.limit,
					cursor: query.cursor
				})
			);
		})
		.post('/admin/tenants/:id/members', ...guards, jsonValidator(adminCreateMembershipSchema), async (c) => {
			const body = c.req.valid('json');
			return c.json(
				await serviceFactory(c.var.db).createMembership({
					actor: c.var.session.user,
					tenantId: c.req.param('id') as Id<'tenant'>,
					body: { ...body, userId: body.userId as Id<'user'> }
				}),
				201
			);
		})
		.patch('/admin/tenants/:id/members/:userId', ...guards, jsonValidator(adminUpdateMembershipSchema), async (c) =>
			c.json(
				await serviceFactory(c.var.db).updateMembership({
					actor: c.var.session.user,
					tenantId: c.req.param('id') as Id<'tenant'>,
					userId: c.req.param('userId') as Id<'user'>,
					body: c.req.valid('json')
				})
			)
		)
		.delete('/admin/tenants/:id/members/:userId', ...guards, async (c) => {
			await serviceFactory(c.var.db).deleteMembership({
				actor: c.var.session.user,
				tenantId: c.req.param('id') as Id<'tenant'>,
				userId: c.req.param('userId') as Id<'user'>
			});
			return c.body(null, 204);
		})
		.get('/admin/tracks', ...guards, queryValidator(adminTrackListQuerySchema), async (c) => {
			const query = c.req.valid('query');
			return c.json(
				await tracksServiceFactory(c.var.db, c.env.R2).listTracks({
					...query,
					tenantId: query.tenantId as Id<'tenant'> | undefined
				})
			);
		})
		.post('/admin/tracks/bulk-delete', ...guards, jsonValidator(adminHardDeleteTracksSchema), async (c) =>
			c.json(
				await tracksServiceFactory(c.var.db, c.env.R2).hardDeleteTracks({
					actor: c.var.session.user,
					input: { trackIds: c.req.valid('json').trackIds as Id<'track'>[] }
				})
			)
		);
}

export const adminRoute = createAdminRoute();
