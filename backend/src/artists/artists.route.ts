import { Hono } from 'hono';
import type { BackendEnv as Env } from '../app.type';
import type { Db } from '../db';
import { queryValidator } from '../http/validation';
import { requireSession, requireTenant } from '../middleware/middleware.guard';
import { artistsQuerySchema } from './artists.dto';
import type { Id } from '../shared/shared.type';
import { createArtistsServiceForDb, type ArtistsService } from './artists.service';

export type ArtistsRouteDeps = {
	createArtistsService?: (db: Db) => ArtistsService;
};

export function createArtistsRoute(deps: ArtistsRouteDeps = {}) {
	const serviceFactory = deps.createArtistsService ?? createArtistsServiceForDb;

	return new Hono<Env>()
		.get('/artists', requireSession(), requireTenant(), queryValidator(artistsQuerySchema), async (c) => {
			const service = serviceFactory(c.var.db);
			return c.json(
				await service.listArtists({
					tenantId: c.var.session.activeTenantId!,
					query: c.req.valid('query')
				})
			);
		})
		.get('/artists/:id', requireSession(), requireTenant(), async (c) => {
			const service = serviceFactory(c.var.db);
			return c.json(
				await service.getArtist({
					tenantId: c.var.session.activeTenantId!,
					artistId: c.req.param('id') as Id<'artist'>
				})
			);
		})
		.get('/artists/:id/tracks', requireSession(), requireTenant(), async (c) => {
			const service = serviceFactory(c.var.db);
			return c.json(
				await service.listArtistTracks({
					tenantId: c.var.session.activeTenantId!,
					artistId: c.req.param('id') as Id<'artist'>
				})
			);
		});
}

export const artistsRoute = createArtistsRoute();
