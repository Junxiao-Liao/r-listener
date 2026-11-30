import { Hono } from 'hono';
import type { BackendEnv as Env } from '../app.type';
import type { Db } from '../db';
import { jsonValidator } from '../http/validation';
import { requireSession } from '../middleware/middleware.guard';
import { createPrefsRepository } from './prefs.repository';
import { createPrefsService, type PrefsService } from './prefs.service';
import { preferencesPatchSchema } from './prefs.dto';

export type PrefsRouteDeps = {
	createPrefsService?: (db: Db) => PrefsService;
};

export function createPrefsRoute(deps: PrefsRouteDeps = {}) {
	const serviceFactory =
		deps.createPrefsService ?? ((db: Db) => createPrefsService(createPrefsRepository(db)));

	return new Hono<Env>()
		.get('/me/preferences', requireSession(), async (c) => {
			const service = serviceFactory(c.var.db);
			return c.json(await service.getPreferences(c.var.session.user.id));
		})
		.patch('/me/preferences', requireSession(), jsonValidator(preferencesPatchSchema), async (c) => {
			const service = serviceFactory(c.var.db);
			return c.json(await service.updatePreferences(c.var.session.user.id, c.req.valid('json')));
		});
}

export const prefsRoute = createPrefsRoute();
