import type { Db } from '../db';
import type { Id } from '../shared/shared.type';
import { createArtistsRepository } from '../artists/artists.repository';
import { createPlaylistsRepository, type PlaylistsRepository } from '../playlists/playlists.repository';
import { toPlaylistDto } from '../playlists/playlists.dto';
import { createTracksRepository, type TracksRepository } from '../tracks/tracks.repository';
import type { ArtistsRepository } from '../artists/artists.repository';
import type { SearchQuery } from './search.dto';
import type { SearchResultsDto } from './search.type';

export type SearchService = {
	search(input: { tenantId: Id<'tenant'>; query: SearchQuery }): Promise<SearchResultsDto>;
};

export function createSearchService(deps: {
	tracksRepository: TracksRepository;
	artistsRepository: ArtistsRepository;
	playlistsRepository: PlaylistsRepository;
}): SearchService {
	return {
		search: async ({ tenantId, query }) => {
			const [tracks, artists, playlists] = await Promise.all([
				deps.tracksRepository.listTracks({
					tenantId,
					q: query.q,
					includePending: false,
					sort: 'title:asc',
					limit: query.limit,
					offset: 0
				}),
				deps.artistsRepository.listArtists({ tenantId, q: query.q }),
				deps.playlistsRepository.listPlaylists({ tenantId, q: query.q })
			]);

			return {
				tracks: tracks.items,
				artists: artists.items.slice(0, query.limit),
				playlists: playlists.items
					.slice(0, query.limit)
					.map((playlist) => toPlaylistDto(playlist.row, playlist.trackCount, playlist.totalDurationMs))
			};
		}
	};
}

export function createSearchServiceForDb(db: Db): SearchService {
	return createSearchService({
		tracksRepository: createTracksRepository(db),
		artistsRepository: createArtistsRepository(db),
		playlistsRepository: createPlaylistsRepository(db)
	});
}
