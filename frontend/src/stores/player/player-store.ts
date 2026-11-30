import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { TrackDto } from '../../api/client';
import { createQueueItemId } from './id';
import { createTelemetryController } from './telemetry';
import { setMediaPlaybackState, updateMediaSession } from './media-session';
import type { PlayerQueueItem, PlayerStatus, RepeatMode } from './types';

const FLUSH_INTERVAL_MS = 15_000;

export type PlayerStore = {
	queue: PlayerQueueItem[];
	currentItemId: string | null;
	status: PlayerStatus;
	positionMs: number;
	durationMs: number;
	volume: number;
	muted: boolean;
	repeatMode: RepeatMode;
	shuffle: boolean;
	autoPlayNext: boolean;
	pendingPlay: boolean;
	pendingSeekMs: number | null;
	lastError: string | null;
	playTracks(tracks: TrackDto[], startIndex?: number, startPositionMs?: number): void;
	setQueue(tracks: TrackDto[], startIndex?: number, autoplay?: boolean, startPositionMs?: number): void;
	enqueueTracks(tracks: TrackDto[], position?: 'next' | 'end'): void;
	playItem(itemId: string): void;
	removeItem(itemId: string): void;
	moveItem(itemId: string, targetIndex: number): void;
	clearQueue(): void;
	play(): void;
	pause(): void;
	togglePlay(): void;
	next(userInitiated?: boolean): void;
	previous(): void;
	seek(positionMs: number): void;
	setVolume(volume: number): void;
	toggleMute(): void;
	setRepeatMode(repeatMode: RepeatMode): void;
	toggleShuffle(): void;
	setAutoPlayNext(autoPlayNext: boolean): void;
	hydrateQueue(queue: PlayerQueueItem[], currentItemId: string | null): void;
};

export type PlayerAudioController = {
	attach(element: HTMLAudioElement): () => void;
};

let audioElement: HTMLAudioElement | null = null;
let syncTimer: ReturnType<typeof setTimeout> | null = null;
let syncImpl: (() => void) | null = null;
let serverSyncEnabled = false;
const telemetry = createTelemetryController();
const retryCounts = new Map<string, number>();

export const usePlayerStore = create<PlayerStore>()(
	persist(
		(set, get) => {
			const currentIndex = () => get().queue.findIndex((item) => item.id === get().currentItemId);

			const transitionTo = (index: number, autoplay: boolean) => {
				const item = get().queue[index];
				if (!item) return;
				set({
					currentItemId: item.id,
					status: autoplay ? 'loading' : 'paused',
					positionMs: 0,
					durationMs: item.track.durationMs ?? 0,
					pendingPlay: autoplay,
					lastError: null
				});
				loadCurrentTrack(autoplay);
				scheduleServerSync();
			};

			const makeItems = (tracks: TrackDto[]) =>
				tracks.map((track) => ({
					id: createQueueItemId(),
					track,
					addedAt: new Date().toISOString()
				}));

			return {
				queue: [],
				currentItemId: null,
				status: 'idle',
				positionMs: 0,
				durationMs: 0,
				volume: 1,
				muted: false,
				repeatMode: 'off',
				shuffle: false,
				autoPlayNext: true,
				pendingPlay: false,
				pendingSeekMs: null,
				lastError: null,

				playTracks: (tracks, startIndex = 0, startPositionMs?: number) => get().setQueue(tracks, startIndex, true, startPositionMs),

				setQueue: (tracks, startIndex = 0, autoplay = true, startPositionMs?: number) => {
					const queue = makeItems(tracks);
					set({ queue, currentItemId: null, positionMs: 0, durationMs: 0, pendingSeekMs: startPositionMs ?? null, lastError: null });
					transitionTo(Math.max(0, Math.min(startIndex, queue.length - 1)), autoplay && queue.length > 0);
				},

				enqueueTracks: (tracks, position = 'end') => {
					if (tracks.length === 0) return;
					const additions = makeItems(tracks);
					const queue = [...get().queue];
					const index = currentIndex();
					const insertAt = position === 'next' && index >= 0 ? index + 1 : queue.length;
					queue.splice(insertAt, 0, ...additions);
					set({ queue });
					if (!get().currentItemId && queue.length > 0) transitionTo(0, false);
					scheduleServerSync();
				},

				playItem: (itemId) => {
					const index = get().queue.findIndex((item) => item.id === itemId);
					if (index >= 0) transitionTo(index, true);
				},

				removeItem: (itemId) => {
					const state = get();
					const index = state.queue.findIndex((item) => item.id === itemId);
					if (index < 0) return;
					const queue = state.queue.filter((item) => item.id !== itemId);
					if (state.currentItemId !== itemId) {
						set({ queue });
						scheduleServerSync();
						return;
					}
					set({ queue });
					if (queue.length === 0) {
						stopAudio();
						set({ currentItemId: null, status: 'idle', positionMs: 0, durationMs: 0, pendingPlay: false });
					} else {
						transitionTo(Math.min(index, queue.length - 1), state.status === 'playing');
					}
					scheduleServerSync();
				},

				moveItem: (itemId, targetIndex) => {
					const queue = [...get().queue];
					const from = queue.findIndex((item) => item.id === itemId);
					if (from < 0) return;
					const to = Math.max(0, Math.min(queue.length - 1, targetIndex));
					const [item] = queue.splice(from, 1);
					if (!item) return;
					queue.splice(to, 0, item);
					set({ queue });
					scheduleServerSync();
				},

				clearQueue: () => {
					stopAudio();
					set({ queue: [], currentItemId: null, status: 'idle', positionMs: 0, durationMs: 0, pendingPlay: false });
					scheduleServerSync();
				},

				play: () => {
					const item = getCurrentItem();
					if (!item) return;
					if (audioElement?.dataset.trackId !== item.track.id) loadCurrentTrack(true);
					else attemptPlay();
				},

				pause: () => {
					audioElement?.pause();
				},

				togglePlay: () => {
					if (get().status === 'playing') get().pause();
					else get().play();
				},

				next: (userInitiated = true) => {
					advance(1, userInitiated);
				},

				previous: () => {
					if (audioElement && audioElement.currentTime > 3) {
						get().seek(0);
						return;
					}
					advance(-1, true);
				},

				seek: (positionMs) => {
					if (!audioElement) return;
					const item = getCurrentItem();
					if (item) {
						telemetry.bufferEvent(item.track, 'progress', audioElement.currentTime * 1000);
						void telemetry.flush();
					}
					audioElement.currentTime = Math.max(0, positionMs / 1000);
					set({ positionMs });
					updateMediaSession(item, get().durationMs, positionMs);
				},

				setVolume: (volume) => {
					const normalized = Math.max(0, Math.min(1, volume));
					set({ volume: normalized, muted: normalized === 0 });
					if (audioElement) {
						audioElement.volume = normalized;
						audioElement.muted = normalized === 0;
					}
				},

				toggleMute: () => {
					const muted = !get().muted;
					set({ muted });
					if (audioElement) audioElement.muted = muted;
				},

				setRepeatMode: (repeatMode) => set({ repeatMode }),
				toggleShuffle: () => set({ shuffle: !get().shuffle }),
				setAutoPlayNext: (autoPlayNext) => set({ autoPlayNext }),

				hydrateQueue: (queue, currentItemId) => {
					serverSyncEnabled = true;
					set({ queue, currentItemId, status: currentItemId ? 'paused' : 'idle', positionMs: 0, pendingPlay: false });
					loadCurrentTrack(false);
				}
			};
		},
		{
			name: 'r-listener-player',
			partialize: (state) => ({
				queue: state.queue,
				currentItemId: state.currentItemId,
				volume: state.volume,
				muted: state.muted,
				repeatMode: state.repeatMode,
				shuffle: state.shuffle,
				autoPlayNext: state.autoPlayNext
			})
		}
	)
);

export function configurePlayerQueueSync(sync: () => void) {
	syncImpl = sync;
}

function getCurrentItem() {
	const state = usePlayerStore.getState();
	return state.queue.find((item) => item.id === state.currentItemId) ?? null;
}

function streamUrl(trackId: string) {
	return `/api/tracks/${trackId}/stream`;
}

function loadCurrentTrack(autoplay: boolean) {
	const item = getCurrentItem();
	if (!audioElement) return;
	if (!item) {
		audioElement.removeAttribute('src');
		audioElement.removeAttribute('data-track-id');
		audioElement.load();
		updateMediaSession(null, 0, 0);
		return;
	}

	audioElement.volume = usePlayerStore.getState().volume;
	audioElement.muted = usePlayerStore.getState().muted;
	audioElement.preload = 'auto';
	if (audioElement.dataset.trackId !== item.track.id) {
		audioElement.dataset.trackId = item.track.id;
		audioElement.src = streamUrl(item.track.id);
		audioElement.load();
		usePlayerStore.setState({ positionMs: 0, durationMs: item.track.durationMs ?? 0 });
	}
	updateMediaSession(item, usePlayerStore.getState().durationMs, 0);
	if (autoplay) attemptPlay();
	warmNextTrack();
}

function attemptPlay() {
	if (!audioElement) return;
	usePlayerStore.setState({ pendingPlay: true });
	void audioElement
		.play()
		.then(() => usePlayerStore.setState({ pendingPlay: false }))
		.catch((error: unknown) => {
			usePlayerStore.setState({
				pendingPlay: true,
				lastError: error instanceof Error ? error.message : 'Playback was blocked.'
			});
		});
}

function stopAudio() {
	if (!audioElement) return;
	audioElement.pause();
	audioElement.removeAttribute('src');
	audioElement.removeAttribute('data-track-id');
	audioElement.load();
	updateMediaSession(null, 0, 0);
	setMediaPlaybackState('none');
}

function peekNextIndex(direction: 1 | -1, wrap: boolean) {
	const state = usePlayerStore.getState();
	if (state.queue.length === 0) return -1;
	const current = state.queue.findIndex((item) => item.id === state.currentItemId);
	if (state.shuffle && direction === 1 && state.queue.length > 1) {
		const choices = state.queue.map((_, index) => index).filter((index) => index !== current);
		return choices[Math.floor(Math.random() * choices.length)] ?? -1;
	}
	const next = current + direction;
	if (next >= 0 && next < state.queue.length) return next;
	return wrap ? (next + state.queue.length) % state.queue.length : -1;
}

function advance(direction: 1 | -1, userInitiated: boolean, ended = false) {
	const state = usePlayerStore.getState();
	if (state.repeatMode === 'one' && ended) {
		if (audioElement) audioElement.currentTime = 0;
		attemptPlay();
		return;
	}
	const wrap = userInitiated || state.repeatMode === 'all';
	const index = peekNextIndex(direction, wrap);
	if (index < 0) {
		usePlayerStore.setState({ status: 'paused', pendingPlay: false });
		setMediaPlaybackState('paused');
		return;
	}
	const item = state.queue[index];
	if (!item) return;
	usePlayerStore.setState({
		currentItemId: item.id,
		status: 'loading',
		positionMs: 0,
		durationMs: item.track.durationMs ?? 0,
		pendingPlay: true,
		lastError: null
	});
	loadCurrentTrack(true);
	scheduleServerSync();
}

function warmNextTrack() {
	const index = peekNextIndex(1, usePlayerStore.getState().repeatMode !== 'off');
	const item = usePlayerStore.getState().queue[index];
	if (!item || typeof fetch !== 'function') return;
	void fetch(streamUrl(item.track.id), {
		credentials: 'include',
		headers: { Range: 'bytes=0-1' }
	}).catch(() => undefined);
}

function scheduleServerSync() {
	if (!syncImpl || !serverSyncEnabled) return;
	if (syncTimer) clearTimeout(syncTimer);
	syncTimer = setTimeout(() => {
		syncTimer = null;
		syncImpl?.();
	}, 250);
}

function handleEnded() {
	const item = getCurrentItem();
	if (!item) return;
	const state = usePlayerStore.getState();
	telemetry.bufferEvent(item.track, 'ended', item.track.durationMs ?? (audioElement?.currentTime ?? 0) * 1000);
	void telemetry.flush();
	if (!state.autoPlayNext) {
		usePlayerStore.setState({ status: 'paused', pendingPlay: false });
		setMediaPlaybackState('paused');
		return;
	}
	advance(1, false, true);
}

function handleAudioError() {
	const item = getCurrentItem();
	if (!item) return;
	const count = retryCounts.get(item.track.id) ?? 0;
	if (count === 0) {
		retryCounts.set(item.track.id, 1);
		loadCurrentTrack(true);
		return;
	}
	retryCounts.delete(item.track.id);
	usePlayerStore.setState({ lastError: 'The stream could not be loaded. Skipping this track.' });
	advance(1, false, true);
}

export function attachPlayerAudio(element: HTMLAudioElement) {
	audioElement = element;
	element.preload = 'auto';
	element.volume = usePlayerStore.getState().volume;
	element.muted = usePlayerStore.getState().muted;

	const onPlay = () => {
		const item = getCurrentItem();
		if (item) telemetry.bufferEvent(item.track, 'play', element.currentTime * 1000);
		usePlayerStore.setState({ status: 'playing', pendingPlay: false, lastError: null });
		setMediaPlaybackState('playing');
	};
	const onPause = () => {
		const item = getCurrentItem();
		if (item) {
			telemetry.bufferEvent(item.track, 'progress', element.currentTime * 1000);
			void telemetry.flush();
		}
		usePlayerStore.setState({ status: 'paused' });
		setMediaPlaybackState('paused');
	};
	const onTimeUpdate = () => {
		const positionMs = element.currentTime * 1000;
		usePlayerStore.setState({ positionMs });
		updateMediaSession(getCurrentItem(), usePlayerStore.getState().durationMs, positionMs);
	};
	const onDurationChange = () => {
		const durationMs = Number.isFinite(element.duration) ? element.duration * 1000 : 0;
		const pendingSeekMs = usePlayerStore.getState().pendingSeekMs;
		if (pendingSeekMs !== null && durationMs > 0) {
			element.currentTime = Math.min(pendingSeekMs, durationMs) / 1000;
			usePlayerStore.setState({ positionMs: pendingSeekMs, pendingSeekMs: null });
		}
		usePlayerStore.setState({ durationMs });
		updateMediaSession(getCurrentItem(), durationMs, usePlayerStore.getState().positionMs);
	};
	const onCanPlay = () => {
		if (usePlayerStore.getState().pendingPlay) attemptPlay();
	};
	const onVisibilityChange = () => {
		if (document.visibilityState === 'hidden') telemetry.beacon();
		else if (usePlayerStore.getState().pendingPlay) attemptPlay();
	};
	const onPageHide = () => telemetry.beacon();

	element.addEventListener('play', onPlay);
	element.addEventListener('pause', onPause);
	element.addEventListener('timeupdate', onTimeUpdate);
	element.addEventListener('durationchange', onDurationChange);
	element.addEventListener('loadedmetadata', onDurationChange);
	element.addEventListener('ended', handleEnded);
	element.addEventListener('error', handleAudioError);
	element.addEventListener('canplay', onCanPlay);
	document.addEventListener('visibilitychange', onVisibilityChange);
	window.addEventListener('pagehide', onPageHide);

	const flushTimer = setInterval(() => {
		if (!element.paused) void telemetry.flush();
	}, FLUSH_INTERVAL_MS);

	if ('mediaSession' in navigator) {
		navigator.mediaSession.setActionHandler('play', () => usePlayerStore.getState().play());
		navigator.mediaSession.setActionHandler('pause', () => usePlayerStore.getState().pause());
		navigator.mediaSession.setActionHandler('previoustrack', () => usePlayerStore.getState().previous());
		navigator.mediaSession.setActionHandler('nexttrack', () => usePlayerStore.getState().next());
		navigator.mediaSession.setActionHandler('seekto', (details) => {
			if (typeof details.seekTime === 'number') usePlayerStore.getState().seek(details.seekTime * 1000);
		});
	}

	loadCurrentTrack(false);

	return () => {
		element.removeEventListener('play', onPlay);
		element.removeEventListener('pause', onPause);
		element.removeEventListener('timeupdate', onTimeUpdate);
		element.removeEventListener('durationchange', onDurationChange);
		element.removeEventListener('loadedmetadata', onDurationChange);
		element.removeEventListener('ended', handleEnded);
		element.removeEventListener('error', handleAudioError);
		element.removeEventListener('canplay', onCanPlay);
		document.removeEventListener('visibilitychange', onVisibilityChange);
		window.removeEventListener('pagehide', onPageHide);
		clearInterval(flushTimer);
		audioElement = null;
	};
}
