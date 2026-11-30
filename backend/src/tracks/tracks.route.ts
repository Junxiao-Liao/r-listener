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
		.get('/tracks/:id/stream', requireSession(), requireTenant(), async (c) => {
			const service = serviceFactory(c.var.db, c.env.R2);
			const object = await service.getStream({
				trackId: c.req.param('id') as Id<'track'>,
				tenantId: c.var.session.activeTenantId!,
				rangeHeader: c.req.header('Range')
			});

			if (c.req.header('Range') && object.range) {
				const range = object.range as { offset: number; length?: number };
				const rangeStart = range.offset;
				const rangeEnd = range.length ? range.offset + range.length - 1 : object.size - 1;
				return new Response(object.body as ReadableStream, {
					status: 206,
					headers: {
						'Content-Type': object.httpMetadata?.contentType ?? 'application/octet-stream',
						'Content-Range': `bytes ${rangeStart}-${rangeEnd}/${object.size}`,
						'Accept-Ranges': 'bytes'
					}
				});
			}

			return new Response(object.body as ReadableStream, {
				headers: {
					'Content-Type': object.httpMetadata?.contentType ?? 'application/octet-stream',
					'Accept-Ranges': 'bytes',
					'Content-Length': String(object.size)
				}
			});
		});
}

export const tracksRoute = createTracksRoute();
