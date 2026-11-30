import type { RecentTrackDto } from '../playback/playback.type';
import type { PlaylistDto } from '../playlists/playlists.type';
import type { TrackDto } from '../tracks/tracks.type';

export type HomeDto = {
	continueListening: RecentTrackDto[];
	recentlyPlayed: RecentTrackDto[];
	recentlyAdded: TrackDto[];
	playlists: PlaylistDto[];
};
