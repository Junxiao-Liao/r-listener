import type { Db } from '../db';
import type { Id } from '../shared/shared.type';
import { createPlaybackRepository, type PlaybackRepository } from '../playback/playback.repository';
import { createPlaylistsRepository, type PlaylistsRepository } from '../playlists/playlists.repository';
import { toPlaylistDto } from '../playlists/playlists.dto';
import { createTracksRepository, type TracksRepository } from '../tracks/tracks.repository';
import type { HomeQuery } from './home.dto';
import type { HomeDto } from './home.type';

export type HomeService = {
	getHome(input: { userId: Id<'user'>; tenantId: Id<'tenant'>; query: HomeQuery }): Promise<HomeDto>;
};

export function createHomeService(deps: {
	playbackRepository: PlaybackRepository;
	tracksRepository: TracksRepository;
	playlistsRepository: PlaylistsRepository;
}): HomeService {
	return {
		getHome: async ({ userId, tenantId, query }) => {
			const [continueListening, recentlyPlayed, recentlyAdded, playlists] = await Promise.all([
				deps.playbackRepository.listContinueListening({
					userId,
					tenantId,
					limit: query.limit
				}),
				deps.playbackRepository.listRecent({
					userId,
					tenantId,
					limit: query.limit
				}),
				deps.tracksRepository.listTracks({
					tenantId,
					includePending: false,
					sort: 'createdAt:desc',
					limit: query.limit,
					offset: 0
				}),
				deps.playlistsRepository.listPlaylists({ tenantId })
			]);

			return {
				continueListening: continueListening.items,
				recentlyPlayed: recentlyPlayed.items,
				recentlyAdded: recentlyAdded.items,
				playlists: playlists.items
					.slice(0, query.limit)
					.map((playlist) => toPlaylistDto(playlist.row, playlist.trackCount, playlist.totalDurationMs))
			};
		}
	};
}

export function createHomeServiceForDb(db: Db): HomeService {
	return createHomeService({
		playbackRepository: createPlaybackRepository(db),
		tracksRepository: createTracksRepository(db),
		playlistsRepository: createPlaylistsRepository(db)
	});
}
