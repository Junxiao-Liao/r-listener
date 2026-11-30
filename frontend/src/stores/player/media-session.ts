import type { PlayerQueueItem } from './types';

function absoluteUrl(url: string) {
	return new URL(url, window.location.origin).href;
}

export function updateMediaSession(item: PlayerQueueItem | null, durationMs: number, positionMs: number) {
	if (!('mediaSession' in navigator)) return;
	if (!item) {
		navigator.mediaSession.metadata = null;
		navigator.mediaSession.playbackState = 'none';
		return;
	}

	const coverUrl = item.track.coverUrl;
	const artwork = coverUrl
		? [96, 192, 512].map((size) => ({
				src: absoluteUrl(coverUrl),
				sizes: `${size}x${size}`
			}))
		: undefined;

	navigator.mediaSession.metadata = new MediaMetadata({
		title: item.track.title,
		artist: item.track.artists.map((artist) => artist.name).join(', ') || 'Unknown artist',
		album: item.track.album ?? '',
		...(artwork ? { artwork } : {})
	});

	if (durationMs > 0 && 'setPositionState' in navigator.mediaSession) {
		try {
			navigator.mediaSession.setPositionState({
				duration: durationMs / 1000,
				playbackRate: 1,
				position: Math.min(positionMs / 1000, durationMs / 1000)
			});
		} catch {
			navigator.mediaSession.setPositionState({ duration: durationMs / 1000 });
		}
	}
}

export function setMediaPlaybackState(state: 'playing' | 'paused' | 'none') {
	if ('mediaSession' in navigator) navigator.mediaSession.playbackState = state;
}
