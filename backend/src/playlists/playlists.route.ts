import { Hono } from 'hono';
import type { BackendEnv as Env } from '../app.type';
import type { Db } from '../db';
import { jsonValidator, queryValidator } from '../http/validation';
import { requireSession, requireTenant, requireTenantEditor } from '../middleware/middleware.guard';
import type { Id } from '../shared/shared.type';
import {
	addPlaylistTrackInputSchema,
	createPlaylistInputSchema,
	movePlaylistTrackInputSchema,
	playlistQuerySchema,
	playlistTracksQuerySchema,
	updatePlaylistInputSchema
} from './playlists.dto';
import { createPlaylistsServiceForDb, type PlaylistsService } from './playlists.service';

export type PlaylistsRouteDeps = {
	createPlaylistsService?: (db: Db) => PlaylistsService;
};

export function createPlaylistsRoute(deps: PlaylistsRouteDeps = {}) {
	const serviceFactory = deps.createPlaylistsService ?? createPlaylistsServiceForDb;

	return new Hono<Env>()
		.get('/playlists', requireSession(), requireTenant(), queryValidator(playlistQuerySchema), async (c) => {
			const service = serviceFactory(c.var.db);
			return c.json(
				await service.listPlaylists({
					tenantId: c.var.session.activeTenantId!,
					query: c.req.valid('query')
				})
			);
		})
		.get('/playlists/:id', requireSession(), requireTenant(), async (c) => {
			const service = serviceFactory(c.var.db);
			return c.json(
				await service.getPlaylist({
					tenantId: c.var.session.activeTenantId!,
					playlistId: c.req.param('id') as Id<'playlist'>
				})
			);
		})
		.post(
			'/playlists',
			requireSession(),
			requireTenant(),
			requireTenantEditor(),
			jsonValidator(createPlaylistInputSchema),
			async (c) => {
				const service = serviceFactory(c.var.db);
				return c.json(
					await service.createPlaylist({
						tenantId: c.var.session.activeTenantId!,
						ownerId: c.var.session.user.id,
						input: c.req.valid('json')
					}),
					201
				);
			}
		)
		.patch(
			'/playlists/:id',
			requireSession(),
			requireTenant(),
			requireTenantEditor(),
			jsonValidator(updatePlaylistInputSchema),
			async (c) => {
				const service = serviceFactory(c.var.db);
				return c.json(
					await service.updatePlaylist({
						tenantId: c.var.session.activeTenantId!,
						playlistId: c.req.param('id') as Id<'playlist'>,
						input: c.req.valid('json')
					})
				);
			}
		)
		.delete(
			'/playlists/:id',
			requireSession(),
			requireTenant(),
			requireTenantEditor(),
			async (c) => {
				const service = serviceFactory(c.var.db);
				await service.deletePlaylist({
					tenantId: c.var.session.activeTenantId!,
					playlistId: c.req.param('id') as Id<'playlist'>
				});
				return c.body(null, 204);
			}
		)
		.get(
			'/playlists/:id/tracks',
			requireSession(),
			requireTenant(),
			queryValidator(playlistTracksQuerySchema),
			async (c) => {
				const service = serviceFactory(c.var.db);
				return c.json(
					await service.listTracks({
						tenantId: c.var.session.activeTenantId!,
						playlistId: c.req.param('id') as Id<'playlist'>,
						query: c.req.valid('query')
					})
				);
			}
		)
		.post(
			'/playlists/:id/tracks',
			requireSession(),
			requireTenant(),
			requireTenantEditor(),
			jsonValidator(addPlaylistTrackInputSchema),
			async (c) => {
				const service = serviceFactory(c.var.db);
				return c.json(
					await service.addTrack({
						tenantId: c.var.session.activeTenantId!,
						playlistId: c.req.param('id') as Id<'playlist'>,
						input: c.req.valid('json')
					}),
					201
				);
			}
		)
		.patch(
			'/playlists/:id/tracks/:trackId',
			requireSession(),
			requireTenant(),
			requireTenantEditor(),
			jsonValidator(movePlaylistTrackInputSchema),
			async (c) => {
				const service = serviceFactory(c.var.db);
				return c.json(
					await service.moveTrack({
						tenantId: c.var.session.activeTenantId!,
						playlistId: c.req.param('id') as Id<'playlist'>,
						trackId: c.req.param('trackId') as Id<'track'>,
						input: c.req.valid('json')
					})
				);
			}
		)
		.delete(
			'/playlists/:id/tracks/:trackId',
			requireSession(),
			requireTenant(),
			requireTenantEditor(),
			async (c) => {
				const service = serviceFactory(c.var.db);
				await service.removeTrack({
					tenantId: c.var.session.activeTenantId!,
					playlistId: c.req.param('id') as Id<'playlist'>,
					trackId: c.req.param('trackId') as Id<'track'>
				});
				return c.body(null, 204);
			}
		);
}

export const playlistsRoute = createPlaylistsRoute();
