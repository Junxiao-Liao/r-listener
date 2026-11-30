import { Hono } from 'hono';
import type { Db } from './db';
import type { BackendEnv } from './app.type';
import { createAppContextMiddleware } from './app.middleware';
import { registerErrorHandlers } from './http/error-handler';
import { healthRoute } from './health/health.route';
import { createMiddlewareService } from './middleware/middleware.service';
import { enforceAuthRateLimit } from './middleware/middleware.guard';
import type { MiddlewareService } from './middleware/middleware.type';
import { authRoute } from './auth/auth.route';
import { prefsRoute } from './prefs/prefs.route';
import { createAdminRoute } from './admin/admin.route';
import type { AdminService } from './admin/admin.service';
import type { AdminTracksService } from './admin/admin.tracks.service';
import { tracksRoute } from './tracks/tracks.route';
import { artistsRoute } from './artists/artists.route';
import { playbackRoute } from './playback/playback.route';
import { queueRoute } from './queue/queue.route';
import { playlistsRoute } from './playlists/playlists.route';
import { searchRoute } from './search/search.route';
import { homeRoute } from './home/home.route';


export type AppOptions = {
	createMiddlewareService?: (input: { db: Db }) => MiddlewareService;
	createAdminService?: (db: Db) => AdminService;
	createAdminTracksService?: (db: Db, r2: R2Bucket) => AdminTracksService;
	configure?: (app: Hono<BackendEnv>) => void;
};

export function createApp(options: AppOptions = {}) {
	const app = new Hono<BackendEnv>();
	const middlewareServiceFactory =
		options.createMiddlewareService ?? (({ db }) => createMiddlewareService(db));

	registerErrorHandlers(app);

	const api = new Hono<BackendEnv>();
	api.use('*', createAppContextMiddleware(middlewareServiceFactory));
	api.use('*', enforceAuthRateLimit());

	api.route('/', healthRoute);
	api.route('/', authRoute);
	api.route('/', prefsRoute);
	api.route(
		'/',
		createAdminRoute({
			createAdminService: options.createAdminService,
			createAdminTracksService: options.createAdminTracksService
		})
	);
	api.route('/', artistsRoute);
	api.route('/', tracksRoute);
	api.route('/', playbackRoute);
	api.route('/', queueRoute);
	api.route('/', playlistsRoute);
	api.route('/', searchRoute);
	api.route('/', homeRoute);


	options.configure?.(api);

	app.route('/api', api);

	return app;
}
