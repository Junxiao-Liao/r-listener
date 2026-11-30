import { Hono } from 'hono';
import type { BackendEnv as Env } from '../app.type';
import type { Db } from '../db';
import { jsonValidator, queryValidator } from '../http/validation';
import { requireSession, requireTenant } from '../middleware/middleware.guard';
import type { Id } from '../shared/shared.type';
import {
	continueListeningQuerySchema,
	playbackEventsBatchSchema,
	recentTracksQuerySchema
} from './playback.dto';
import { createPlaybackServiceForDb, type PlaybackService } from './playback.service';
import type { PlaybackEventInput } from './playback.type';

export type PlaybackRouteDeps = {
	createPlaybackService?: (db: Db) => PlaybackService;
};

export function createPlaybackRoute(deps: PlaybackRouteDeps = {}) {
	const serviceFactory = deps.createPlaybackService ?? createPlaybackServiceForDb;

	return new Hono<Env>()
		.post(
			'/playback-events',
			requireSession(),
			requireTenant(),
			jsonValidator(playbackEventsBatchSchema),
			async (c) => {
				const body = c.req.valid('json');
				const service = serviceFactory(c.var.db);
				await service.recordEvents({
					userId: c.var.session.user.id,
					tenantId: c.var.session.activeTenantId!,
					events: body.events as PlaybackEventInput[]
				});
				return c.body(null, 204);
			}
		)
		.get(
			'/me/recent-tracks',
			requireSession(),
			requireTenant(),
			queryValidator(recentTracksQuerySchema),
			async (c) => {
				const query = c.req.valid('query');
				const service = serviceFactory(c.var.db);
				return c.json(
					await service.listRecent({
						userId: c.var.session.user.id,
						tenantId: c.var.session.activeTenantId!,
						limit: query.limit,
						cursor: query.cursor
					})
				);
			}
		)
		.get(
			'/me/continue-listening',
			requireSession(),
			requireTenant(),
			queryValidator(continueListeningQuerySchema),
			async (c) => {
				const query = c.req.valid('query');
				const service = serviceFactory(c.var.db);
				return c.json(
					await service.listContinueListening({
						userId: c.var.session.user.id,
						tenantId: c.var.session.activeTenantId! as Id<'tenant'>,
						limit: query.limit
					})
				);
			}
		);
}

export const playbackRoute = createPlaybackRoute();
