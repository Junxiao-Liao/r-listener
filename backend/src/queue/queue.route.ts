import { Hono } from 'hono';
import type { BackendEnv as Env } from '../app.type';
import type { Db } from '../db';
import { jsonValidator } from '../http/validation';
import { requireSession, requireTenant } from '../middleware/middleware.guard';
import type { Id } from '../shared/shared.type';
import { addQueueItemsInputSchema, syncQueueInputSchema, updateQueueItemInputSchema } from './queue.dto';
import { createQueueServiceForDb, type QueueService } from './queue.service';

export type QueueRouteDeps = {
	createQueueService?: (db: Db) => QueueService;
};

export function createQueueRoute(deps: QueueRouteDeps = {}) {
	const serviceFactory = deps.createQueueService ?? createQueueServiceForDb;

	return new Hono<Env>()
		.get('/queue', requireSession(), requireTenant(), async (c) => {
			const service = serviceFactory(c.var.db);
			return c.json(
				await service.getState({
					userId: c.var.session.user.id,
					tenantId: c.var.session.activeTenantId!
				})
			);
		})
		.post(
			'/queue/items',
			requireSession(),
			requireTenant(),
			jsonValidator(addQueueItemsInputSchema),
			async (c) => {
				const body = c.req.valid('json');
				const service = serviceFactory(c.var.db);
				return c.json(
					await service.addItems({
						userId: c.var.session.user.id,
						tenantId: c.var.session.activeTenantId!,
						trackIds: body.trackIds as Id<'track'>[],
						position: body.position ?? null
					}),
					201
				);
			}
		)
		.patch(
			'/queue/items/:id',
			requireSession(),
			requireTenant(),
			jsonValidator(updateQueueItemInputSchema),
			async (c) => {
				const body = c.req.valid('json');
				const service = serviceFactory(c.var.db);
				return c.json(
					await service.updateItem({
						userId: c.var.session.user.id,
						tenantId: c.var.session.activeTenantId!,
						itemId: c.req.param('id') as Id<'queue_item'>,
						position: body.position,
						isCurrent: body.isCurrent
					})
				);
			}
		)
		.put(
			'/queue/sync',
			requireSession(),
			requireTenant(),
			jsonValidator(syncQueueInputSchema),
			async (c) => {
				const service = serviceFactory(c.var.db);
				return c.json(
					await service.syncQueue({
						userId: c.var.session.user.id,
						tenantId: c.var.session.activeTenantId!,
						input: c.req.valid('json')
					})
				);
			}
		)
		.post('/queue/shuffle', requireSession(), requireTenant(), async (c) => {
			const service = serviceFactory(c.var.db);
			return c.json(
				await service.shuffleQueue({
					userId: c.var.session.user.id,
					tenantId: c.var.session.activeTenantId!
				})
			);
		})
		.delete('/queue/items/:id', requireSession(), requireTenant(), async (c) => {
			const service = serviceFactory(c.var.db);
			return c.json(
				await service.deleteItem({
					userId: c.var.session.user.id,
					tenantId: c.var.session.activeTenantId!,
					itemId: c.req.param('id') as Id<'queue_item'>
				})
			);
		})
		.delete('/queue', requireSession(), requireTenant(), async (c) => {
			const service = serviceFactory(c.var.db);
			await service.clearQueue({
				userId: c.var.session.user.id,
				tenantId: c.var.session.activeTenantId!
			});
			return c.body(null, 204);
		});
}

export const queueRoute = createQueueRoute();
