import { Hono } from 'hono';
import type { BackendEnv as Env } from '../app.type';
import type { Db } from '../db';
import { formValidator, jsonValidator, queryValidator } from '../http/validation';
import { requireSession, requireTenant, requireTenantEditor } from '../middleware/middleware.guard';
import { apiError } from '../http/api-error';
import {
	finalizeTrackInputSchema,
	lyricsInputSchema,
	trackQuerySchema,
	updateTrackInputSchema,
	uploadTrackFormSchema
} from './tracks.dto';
import { createTracksServiceForDb, type TracksService } from './tracks.service';
import { createStreamTicketPayload, signStreamTicket } from './stream-auth';
import { resolveStreamTenant } from './stream-access';
import type { Id } from '../shared/shared.type';

export type TracksRouteDeps = {
	createTracksService?: (db: Db, r2: R2Bucket) => TracksService;
};

export function createTracksRoute(deps: TracksRouteDeps = {}) {
	const serviceFactory = deps.createTracksService ?? createTracksServiceForDb;

	return new Hono<Env>()
		.get('/tracks', requireSession(), requireTenant(), queryValidator(trackQuerySchema), async (c) => {
			const query = c.req.valid('query');
			const service = serviceFactory(c.var.db, c.env.R2);
			const isEditor =
				c.var.session.user.isAdmin || c.var.session.role === 'owner' || c.var.session.role === 'member';

			return c.json(
				await service.listTracks({
					tenantId: c.var.session.activeTenantId!,
					isEditor,
					query
				})
			);
		})
		.get('/tracks/:id', requireSession(), requireTenant(), async (c) => {
			const service = serviceFactory(c.var.db, c.env.R2);
			const track = await service.getTrack(
				c.req.param('id') as Id<'track'>,
				c.var.session.activeTenantId!
			);

			if (!track) {
				throw apiError(404, 'track_not_found', 'Track not found.');
			}

			return c.json(track);
		})
		.get('/tracks/:id/stream-ticket', requireSession(), requireTenant(), async (c) => {
			const trackId = c.req.param('id') as Id<'track'>;
			const tenantId = c.var.session.activeTenantId!;
			const service = serviceFactory(c.var.db, c.env.R2);
			const track = await service.getTrack(trackId, tenantId);
			if (!track) {
				throw apiError(404, 'track_not_found', 'Track not found.');
			}
			if (track.status !== 'ready') {
				throw apiError(404, 'track_not_ready', 'Track is not ready for streaming.');
			}

			const payload = createStreamTicketPayload(tenantId, trackId);
			const signature = await signStreamTicket(c.env.SESSION_SECRET, payload);
			const query = new URLSearchParams({
				tenant: payload.tenantId,
				exp: String(payload.expiresAtSeconds),
				signature
			});
			return c.json({
				url: `/api/tracks/${trackId}/stream?${query.toString()}`,
				expiresAt: new Date(payload.expiresAtSeconds * 1000).toISOString()
			});
		})
		.post(
			'/tracks',
			requireSession(),
			requireTenant(),
			requireTenantEditor(),
			formValidator(uploadTrackFormSchema),
			async (c) => {
				const form = c.req.valid('form');
				const service = serviceFactory(c.var.db, c.env.R2);
				const { file, cover, ...metadata } = form;
				const track = await service.createTrack({
					tenantId: c.var.session.activeTenantId!,
					uploaderId: c.var.session.user.id,
					file,
					coverFile: cover,
					metadata
				});

				return c.json(track, 201);
			}
		)
		.post(
			'/tracks/:id/finalize',
			requireSession(),
			requireTenant(),
			requireTenantEditor(),
			jsonValidator(finalizeTrackInputSchema),
			async (c) => {
				const service = serviceFactory(c.var.db, c.env.R2);
				const track = await service.finalizeTrack({
					trackId: c.req.param('id') as Id<'track'>,
					tenantId: c.var.session.activeTenantId!,
					input: c.req.valid('json')
				});

				return c.json(track);
			}
		)
		.patch(
			'/tracks/:id',
			requireSession(),
			requireTenant(),
			requireTenantEditor(),
			jsonValidator(updateTrackInputSchema),
			async (c) => {
				const service = serviceFactory(c.var.db, c.env.R2);
				const track = await service.updateTrack({
					trackId: c.req.param('id') as Id<'track'>,
					tenantId: c.var.session.activeTenantId!,
					input: c.req.valid('json')
				});

				return c.json(track);
			}
		)
		.put(
			'/tracks/:id/lyrics',
			requireSession(),
			requireTenant(),
			requireTenantEditor(),
			jsonValidator(lyricsInputSchema),
			async (c) => {
				const service = serviceFactory(c.var.db, c.env.R2);
				const track = await service.setLyrics({
					trackId: c.req.param('id') as Id<'track'>,
					tenantId: c.var.session.activeTenantId!,
					input: c.req.valid('json')
				});

				return c.json(track);
			}
		)
		.delete(
			'/tracks/:id/lyrics',
			requireSession(),
			requireTenant(),
			requireTenantEditor(),
			async (c) => {
				const service = serviceFactory(c.var.db, c.env.R2);
				await service.clearLyrics(
					c.req.param('id') as Id<'track'>,
					c.var.session.activeTenantId!
				);

				return c.body(null, 204);
			}
		)
		.delete(
			'/tracks/:id',
			requireSession(),
			requireTenant(),
			requireTenantEditor(),
			async (c) => {
				const service = serviceFactory(c.var.db, c.env.R2);
				const deleted = await service.softDeleteTrack(
					c.req.param('id') as Id<'track'>,
					c.var.session.activeTenantId!
				);

				if (!deleted) {
					throw apiError(404, 'track_not_found', 'Track not found.');
				}

				return c.body(null, 204);
			}
		)
		.get('/tracks/:id/cover', requireSession(), requireTenant(), async (c) => {
			const service = serviceFactory(c.var.db, c.env.R2);
			const object = await service.getCover({
				trackId: c.req.param('id') as Id<'track'>,
				tenantId: c.var.session.activeTenantId!
			});

			return new Response(object.body as ReadableStream, {
				headers: {
					'Content-Type': object.httpMetadata?.contentType ?? 'application/octet-stream',
					'Content-Length': String(object.size),
					'Cache-Control': 'public, max-age=31536000, immutable'
				}
			});
		})
		.get('/tracks/:id/stream', async (c) => {
			const trackId = c.req.param('id') as Id<'track'>;
			const tenantId = await resolveStreamTenant(c, trackId);
			if (!tenantId) {
				throw apiError(401, 'unauthenticated', 'Authentication required.');
			}

			const service = serviceFactory(c.var.db, c.env.R2);
			const result = await service.getStream({
				trackId,
				tenantId,
				rangeHeader: c.req.header('Range')
			});

			if (result.type === 'unsatisfiable') {
				return new Response(null, {
					status: 416,
					headers: {
						'Accept-Ranges': 'bytes',
						'Content-Range': `bytes */${result.totalSize}`,
						'Cache-Control': 'no-store'
					}
				});
			}

			const headers = {
				'Content-Type': result.object.httpMetadata?.contentType ?? 'application/octet-stream',
				'Accept-Ranges': 'bytes',
				'Cache-Control': 'private, max-age=3600, no-transform',
				ETag: result.object.httpEtag
			};

			if (result.type === 'range') {
				return new Response(result.object.body as ReadableStream, {
					status: 206,
					headers: {
						...headers,
						'Content-Length': String(result.range.length),
						'Content-Range': `bytes ${result.range.offset}-${result.range.end}/${result.totalSize}`
					}
				});
			}

			return new Response(result.object.body as ReadableStream, {
				headers: {
					...headers,
					'Content-Length': String(result.totalSize)
				}
			});
		});
}

export const tracksRoute = createTracksRoute();
