import { describe, expect, it, vi } from 'vitest';
import type { Db } from '../db';
import type { Id } from '../shared/shared.type';
import { sqlParams } from '../test/sql';
import { createTracksRepository, type TrackRow } from './tracks.repository';

describe('tracks repository', () => {
	it('batches artist lookups so each query stays within the D1 bound-parameter limit', async () => {
		const trackRows = Array.from({ length: 205 }, (_, index) => trackRow(`trk_${index}`));
		const fixture = createListTracksDb(trackRows);
		const repository = createTracksRepository(fixture.db as unknown as Db);

		const result = await repository.listTracks({
			tenantId: 'tnt_a' as Id<'tenant'>,
			q: undefined,
			includePending: false
		});

		expect(fixture.artistWhereExpressions.length).toBeGreaterThan(1);
		for (const expression of fixture.artistWhereExpressions) {
			expect(sqlParams(expression).length).toBeLessThanOrEqual(100);
		}
		expect(result.items).toHaveLength(205);
		expect(result.items[0]?.artists).toEqual([
			{ id: 'art_trk_0', name: 'Artist trk_0' }
		]);
		expect(result.items[204]?.artists).toEqual([
			{ id: 'art_trk_204', name: 'Artist trk_204' }
		]);
	});
});

function createListTracksDb(trackRows: TrackRow[]) {
	const artistWhereExpressions: unknown[] = [];
	const db = {
		select: vi.fn((selection?: unknown) => {
			if (selection === undefined) {
				const trackQuery = {
					from: vi.fn(() => trackQuery),
					where: vi.fn(() => trackQuery),
					orderBy: vi.fn(async () => trackRows)
				};
				return trackQuery;
			}

			let artistWhere: unknown;
			const artistQuery = {
				from: vi.fn(() => artistQuery),
				innerJoin: vi.fn(() => artistQuery),
				where: vi.fn((expression: unknown) => {
					artistWhere = expression;
					artistWhereExpressions.push(expression);
					return artistQuery;
				}),
				orderBy: vi.fn(async () =>
					sqlParams(artistWhere).map((trackId) => ({
						trackId,
						id: `art_${trackId}`,
						name: `Artist ${trackId}`
					}))
				)
			};
			return artistQuery;
		})
	};

	return { db, artistWhereExpressions };
}

function trackRow(id: string): TrackRow {
	const now = new Date('2026-01-01T00:00:00.000Z');
	return {
		id,
		tenantId: 'tnt_a',
		uploaderId: 'usr_a',
		title: `Title ${id}`,
		album: null,
		durationMs: 1000,
		contentType: 'audio/mpeg',
		sizeBytes: 1000,
		trackNumber: null,
		genre: null,
		year: null,
		lyricsLrc: null,
		lyricsStatus: 'none',
		audioHash: null,
		audioR2Key: `audio/${id}.mp3`,
		coverR2Key: null,
		status: 'ready',
		createdAt: now,
		updatedAt: now,
		deletedAt: null
	};
}
