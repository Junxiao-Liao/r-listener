import { Hono } from 'hono';
import type { BackendEnv as Env } from '../app.type';
import type { Db } from '../db';
import { queryValidator } from '../http/validation';
import { requireSession, requireTenant } from '../middleware/middleware.guard';
import { searchQuerySchema } from './search.dto';
import { createSearchServiceForDb, type SearchService } from './search.service';

export type SearchRouteDeps = {
	createSearchService?: (db: Db) => SearchService;
};

export function createSearchRoute(deps: SearchRouteDeps = {}) {
	const serviceFactory = deps.createSearchService ?? createSearchServiceForDb;

	return new Hono<Env>().get(
		'/search',
		requireSession(),
		requireTenant(),
		queryValidator(searchQuerySchema),
		async (c) => {
			const service = serviceFactory(c.var.db);
			return c.json(
				await service.search({
					tenantId: c.var.session.activeTenantId!,
					query: c.req.valid('query')
				})
			);
		}
	);
}

export const searchRoute = createSearchRoute();
