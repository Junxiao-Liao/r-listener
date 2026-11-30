import { and, asc, eq, inArray, isNull } from 'drizzle-orm';
import type { Db } from '../db';
import { collectInBatches } from '../db/batch';
import type { Id } from '../shared/shared.type';
import { artists, trackArtists } from './artists.orm';
import type { ArtistDto } from './artists.type';

export async function loadArtistsByTrackIds(
	db: Db,
	trackIds: readonly string[]
): Promise<Map<string, ArtistDto[]>> {
	if (trackIds.length === 0) return new Map();

	const rows = await collectInBatches([...new Set(trackIds)], async (batch) =>
		db
			.select({
				trackId: trackArtists.trackId,
				id: artists.id,
				name: artists.name
			})
			.from(trackArtists)
			.innerJoin(artists, eq(artists.id, trackArtists.artistId))
			.where(and(inArray(trackArtists.trackId, batch), isNull(artists.deletedAt)))
			.orderBy(asc(trackArtists.trackId), asc(trackArtists.position))
	);

	const map = new Map<string, ArtistDto[]>();
	for (const row of rows) {
		const list = map.get(row.trackId) ?? [];
		list.push({ id: row.id as Id<'artist'>, name: row.name });
		map.set(row.trackId, list);
	}
	return map;
}
