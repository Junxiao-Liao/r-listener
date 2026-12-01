import { and, asc, desc, eq, isNull, like, or, sql } from 'drizzle-orm';
import type { Db } from '../db';
import type { Id } from '../shared/shared.type';
import { createId } from '../shared/id';
import { artists, trackArtists } from '../artists/artists.orm';
import { artistNameKey, dedupeArtistNames } from '../artists/artists.util';
import { loadArtistsByTrackIds } from '../artists/track-artists.repository';
import { toTrackDto, toTrackListItemDto } from './tracks.dto';
import { tracks } from './tracks.orm';
import type { LyricsStatus, TrackDto, TrackStatus } from './tracks.type';
import type { TrackSort } from './tracks.dto';

export type TrackRow = typeof tracks.$inferSelect;

export type ListTracksInput = {
	tenantId: Id<'tenant'>;
	q?: string | undefined;
	includePending: boolean;
	sort: TrackSort;
	limit: number;
	offset: number;
};

export type ListTracksResult = {
	items: TrackDto[];
	hasMore: boolean;
};

export type TracksRepository = {
	listTracks(input: ListTracksInput): Promise<ListTracksResult>;
	findById(trackId: Id<'track'>, tenantId: Id<'tenant'>): Promise<TrackDto | null>;
	findRowById(trackId: Id<'track'>, tenantId: Id<'tenant'>): Promise<TrackRow | null>;
	createTrack(input: CreateTrackInput): Promise<TrackDto>;
	finalizeTrack(input: FinalizeTrackRepoInput): Promise<TrackDto>;
	updateTrack(input: UpdateTrackRepoInput): Promise<TrackDto>;
	setLyrics(input: SetLyricsRepoInput): Promise<TrackDto>;
	clearLyrics(trackId: Id<'track'>, tenantId: Id<'tenant'>, now: Date): Promise<TrackDto>;
	softDelete(trackId: Id<'track'>, tenantId: Id<'tenant'>, now: Date): Promise<TrackDto | null>;
};

export type CreateTrackInput = {
	id: Id<'track'>;
	tenantId: Id<'tenant'>;
	uploaderId: Id<'user'>;
	title: string;
	artistNames: string[];
	album: string | null;
	contentType: string;
	sizeBytes: number;
	audioHash: string;
	audioR2Key: string;
	coverR2Key: string | null;
	now: Date;
};

export type FinalizeTrackRepoInput = {
	trackId: Id<'track'>;
	tenantId: Id<'tenant'>;
	durationMs: number;
	lyricsLrc: string | null;
	lyricsStatus: LyricsStatus;
	trackNumber: number | null;
	genre: string | null;
	year: number | null;
	now: Date;
};

export type UpdateTrackRepoInput = {
	trackId: Id<'track'>;
	tenantId: Id<'tenant'>;
	patch: {
		title?: string;
		artistNames?: string[];
		album?: string | null;
		trackNumber?: number | null;
		genre?: string | null;
		year?: number | null;
		durationMs?: number | null;
	};
	now: Date;
};

export type SetLyricsRepoInput = {
	trackId: Id<'track'>;
	tenantId: Id<'tenant'>;
	lyricsLrc: string;
	lyricsStatus: LyricsStatus;
	now: Date;
};

export function createTracksRepository(db: Db): TracksRepository {
	return {
		listTracks: async (input) => {
			const conditions = [eq(tracks.tenantId, input.tenantId), isNull(tracks.deletedAt)];

			if (!input.includePending) {
				conditions.push(eq(tracks.status, 'ready' satisfies TrackStatus));
			}

			if (input.q) {
				const pattern = `%${input.q}%`;
				conditions.push(or(like(tracks.title, pattern), like(tracks.album, pattern), sql`EXISTS (
					SELECT 1 FROM ${trackArtists}
					INNER JOIN ${artists} ON ${artists.id} = ${trackArtists.artistId}
					WHERE ${trackArtists.trackId} = ${tracks.id}
						AND ${artists.deletedAt} IS NULL
						AND ${artists.name} LIKE ${pattern}
				)`)!);
			}

			const sortColumns = {
				createdAt: tracks.createdAt,
				title: tracks.title,
				album: tracks.album,
				durationMs: tracks.durationMs
			} as const;
			const [sortField, sortDirection] = input.sort.split(':') as [
				keyof typeof sortColumns,
				'asc' | 'desc'
			];
			const sortColumn = sortColumns[sortField];
			const rows = await db
				.select()
				.from(tracks)
				.where(and(...conditions))
				.orderBy(sortDirection === 'asc' ? asc(sortColumn) : desc(sortColumn), asc(tracks.id))
				.limit(input.limit + 1)
				.offset(input.offset);
			const pageRows = rows.slice(0, input.limit);

			return { items: await toDtos(pageRows, true), hasMore: rows.length > input.limit };
		},

		findById: async (trackId, tenantId) => {
			const rows = await db
				.select()
				.from(tracks)
				.where(and(eq(tracks.id, trackId), eq(tracks.tenantId, tenantId), isNull(tracks.deletedAt)))
				.limit(1);

			return rows[0] ? (await toDtos([rows[0]]))[0]! : null;
		},

		findRowById: async (trackId, tenantId) => {
			const rows = await db
				.select()
				.from(tracks)
				.where(and(eq(tracks.id, trackId), eq(tracks.tenantId, tenantId), isNull(tracks.deletedAt)))
				.limit(1);
			return rows[0] ?? null;
		},

		createTrack: async (input) => {
			const row: typeof tracks.$inferInsert = {
				id: input.id,
				tenantId: input.tenantId,
				uploaderId: input.uploaderId,
				title: input.title,
				album: input.album,
				contentType: input.contentType,
				sizeBytes: input.sizeBytes,
				audioHash: input.audioHash,
				audioR2Key: input.audioR2Key,
				coverR2Key: input.coverR2Key,
				status: 'pending',
				lyricsStatus: 'none',
				createdAt: input.now,
				updatedAt: input.now
			};
			await db.insert(tracks).values(row);
			await replaceTrackArtists(input.id, input.tenantId, input.artistNames, input.now);
			const created = await db
				.select()
				.from(tracks)
				.where(eq(tracks.id, input.id))
				.limit(1);
			const dto = (await toDtos(created))[0]!;
			return dto;
		},

		finalizeTrack: async (input) => {
			await db
				.update(tracks)
				.set({
					status: 'ready',
					durationMs: input.durationMs,
					lyricsLrc: input.lyricsLrc,
					lyricsStatus: input.lyricsStatus,
					trackNumber: input.trackNumber,
					genre: input.genre,
					year: input.year,
					updatedAt: input.now
				})
				.where(and(eq(tracks.id, input.trackId), eq(tracks.tenantId, input.tenantId)));
			const updated = await db
				.select()
				.from(tracks)
				.where(and(eq(tracks.id, input.trackId), eq(tracks.tenantId, input.tenantId)))
				.limit(1);
			return (await toDtos(updated))[0]!;
		},

		updateTrack: async (input) => {
			const set: Record<string, unknown> = { updatedAt: input.now };
			if (input.patch.title !== undefined) set.title = input.patch.title;
			if (input.patch.album !== undefined) set.album = input.patch.album;
			if (input.patch.trackNumber !== undefined) set.trackNumber = input.patch.trackNumber;
			if (input.patch.genre !== undefined) set.genre = input.patch.genre;
			if (input.patch.year !== undefined) set.year = input.patch.year;
			if (input.patch.durationMs !== undefined) set.durationMs = input.patch.durationMs;

			await db
				.update(tracks)
				.set(set as never)
				.where(and(eq(tracks.id, input.trackId), eq(tracks.tenantId, input.tenantId)));
			if (input.patch.artistNames !== undefined) {
				await replaceTrackArtists(
					input.trackId,
					input.tenantId,
					input.patch.artistNames,
					input.now
				);
			}
			const updated = await db
				.select()
				.from(tracks)
				.where(and(eq(tracks.id, input.trackId), eq(tracks.tenantId, input.tenantId)))
				.limit(1);
			return (await toDtos(updated))[0]!;
		},

		setLyrics: async (input) => {
			await db
				.update(tracks)
				.set({
					lyricsLrc: input.lyricsLrc,
					lyricsStatus: input.lyricsStatus,
					updatedAt: input.now
				})
				.where(and(eq(tracks.id, input.trackId), eq(tracks.tenantId, input.tenantId)));
			const updated = await db
				.select()
				.from(tracks)
				.where(and(eq(tracks.id, input.trackId), eq(tracks.tenantId, input.tenantId)))
				.limit(1);
			return (await toDtos(updated))[0]!;
		},

		clearLyrics: async (trackId, tenantId, now) => {
			await db
				.update(tracks)
				.set({
					lyricsLrc: null,
					lyricsStatus: 'none',
					updatedAt: now
				})
				.where(and(eq(tracks.id, trackId), eq(tracks.tenantId, tenantId)));
			const updated = await db
				.select()
				.from(tracks)
				.where(and(eq(tracks.id, trackId), eq(tracks.tenantId, tenantId)))
				.limit(1);
			return (await toDtos(updated))[0]!;
		},

		softDelete: async (trackId, tenantId, now) => {
			const rows = await db
				.update(tracks)
				.set({ deletedAt: now, updatedAt: now })
				.where(and(eq(tracks.id, trackId), eq(tracks.tenantId, tenantId), isNull(tracks.deletedAt)))
				.returning();
			return rows[0] ? (await toDtos([rows[0]]))[0]! : null;
		}
	};

	async function toDtos(rows: TrackRow[], listItems = false): Promise<TrackDto[]> {
		const artistMap = await loadArtistsByTrackIds(db, rows.map((row) => row.id));
		return rows.map((row) => {
			const artists = artistMap.get(row.id) ?? [];
			const coverUrl = trackCoverUrl(row);
			return listItems ? toTrackListItemDto(row, coverUrl, artists) : toTrackDto(row, coverUrl, artists);
		});
	}

	function trackCoverUrl(row: TrackRow): string | null {
		return row.coverR2Key ? `/api/tracks/${row.id}/cover` : null;
	}

	async function replaceTrackArtists(
		trackId: Id<'track'>,
		tenantId: Id<'tenant'>,
		names: readonly string[],
		now: Date
	): Promise<void> {
		await db.delete(trackArtists).where(eq(trackArtists.trackId, trackId));
		const artistRows = await upsertArtists(tenantId, names, now);
		if (artistRows.length === 0) return;
		const taRows = artistRows.map((artist, position) => ({
			trackId,
			artistId: artist.id,
			position,
			createdAt: now
		}));

		const D1_TRACK_ARTIST_ROWS_PER_INSERT = 20;
		for (let i = 0; i < taRows.length; i += D1_TRACK_ARTIST_ROWS_PER_INSERT) {
			await db.insert(trackArtists).values(taRows.slice(i, i + D1_TRACK_ARTIST_ROWS_PER_INSERT));
		}
	}

	async function upsertArtists(
		tenantId: Id<'tenant'>,
		names: readonly string[],
		now: Date
	): Promise<Array<typeof artists.$inferSelect>> {
		const normalized = dedupeArtistNames(names);
		const rows: Array<typeof artists.$inferSelect> = [];

		for (const name of normalized) {
			const nameKey = artistNameKey(name);
			const existing = await db
				.select()
				.from(artists)
				.where(and(eq(artists.tenantId, tenantId), eq(artists.nameKey, nameKey)))
				.limit(1);
			if (existing[0]) {
				if (existing[0].deletedAt !== null) {
					const restored = await db
						.update(artists)
						.set({ deletedAt: null, updatedAt: now })
						.where(eq(artists.id, existing[0].id))
						.returning();
					rows.push(restored[0] ?? existing[0]);
				} else {
					rows.push(existing[0]);
				}
				continue;
			}

			const row: typeof artists.$inferInsert = {
				id: createId('art_'),
				tenantId,
				name,
				nameKey,
				createdAt: now,
				updatedAt: now
			};
			await db.insert(artists).values(row);
			const created = await db
				.select()
				.from(artists)
				.where(eq(artists.id, row.id))
				.limit(1);
			rows.push(created[0]!);
		}

		return rows;
	}
}
