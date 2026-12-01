import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { TrackDto } from '../../api/client';
import { createQueueItemId } from './id';
import { createTelemetryController } from './telemetry';
import { setMediaPlaybackState, updateMediaSession } from './media-session';
import { configurePlaybackAudioSession } from './audio-session';
import { preparedAudioCache } from './prepared-audio';
import { getStreamTicket, peekStreamTicket } from './stream-tickets';
import type { PlayerQueueItem, PlayerStatus, RepeatMode } from './types';

const FLUSH_INTERVAL_MS = 15_000;
const SEEK_TARGET_TOLERANCE_MS = 1_000;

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
let queueLocallyControlled = false;
let intentionalSeekTargetMs: number | null = null;
let progressedSinceSource = false;
let wrapTransitionInProgress = false;
let shuffleNext: { currentItemId: string; nextItemId: string } | null = null;
const telemetry = createTelemetryController();
const retryCounts = new Map<string, number>();

export const usePlayerStore = create<PlayerStore>()(
	persist(
		(set, get) => {
			const currentIndex = () => get().queue.findIndex((item) => item.id === get().currentItemId);

			const transitionTo = (index: number, autoplay: boolean) => {
				markLocalQueueControl();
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
					markLocalQueueControl();
					shuffleNext = null;
					const queue = makeItems(tracks);
					set({ queue, currentItemId: null, positionMs: 0, durationMs: 0, pendingSeekMs: startPositionMs ?? null, lastError: null });
					transitionTo(Math.max(0, Math.min(startIndex, queue.length - 1)), autoplay && queue.length > 0);
				},

				enqueueTracks: (tracks, position = 'end') => {
					if (tracks.length === 0) return;
					markLocalQueueControl();
					const additions = makeItems(tracks);
					const queue = [...get().queue];
					const index = currentIndex();
					const insertAt = position === 'next' && index >= 0 ? index + 1 : queue.length;
					queue.splice(insertAt, 0, ...additions);
					set({ queue });
					if (!get().currentItemId && queue.length > 0) transitionTo(0, false);
					refreshNextPreparation();
					scheduleServerSync();
				},

				playItem: (itemId) => {
					const index = get().queue.findIndex((item) => item.id === itemId);
					if (index >= 0) transitionTo(index, true);
				},

				removeItem: (itemId) => {
					markLocalQueueControl();
					const state = get();
					const index = state.queue.findIndex((item) => item.id === itemId);
					if (index < 0) return;
					const queue = state.queue.filter((item) => item.id !== itemId);
					if (state.currentItemId !== itemId) {
						set({ queue });
						refreshNextPreparation();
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
					markLocalQueueControl();
					const queue = [...get().queue];
					const from = queue.findIndex((item) => item.id === itemId);
					if (from < 0) return;
					const to = Math.max(0, Math.min(queue.length - 1, targetIndex));
					const [item] = queue.splice(from, 1);
					if (!item) return;
					queue.splice(to, 0, item);
					set({ queue });
					refreshNextPreparation();
					scheduleServerSync();
				},

				clearQueue: () => {
					markLocalQueueControl();
					stopAudio();
					set({ queue: [], currentItemId: null, status: 'idle', positionMs: 0, durationMs: 0, pendingPlay: false });
					scheduleServerSync();
				},

				play: () => {
					const item = getCurrentItem();
					if (!item) return;
					markLocalQueueControl();
					configurePlaybackAudioSession();
					prepareNextTrack();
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
					const clampedPositionMs = Math.max(0, positionMs);
					markIntentionalSeek(clampedPositionMs);
					audioElement.currentTime = clampedPositionMs / 1000;
					set({ positionMs: clampedPositionMs });
					updateMediaSession(item, get().durationMs, clampedPositionMs);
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

				setRepeatMode: (repeatMode) => {
					set({ repeatMode });
					refreshNextPreparation();
				},
				toggleShuffle: () => {
					shuffleNext = null;
					set({ shuffle: !get().shuffle });
					refreshNextPreparation();
				},
				setAutoPlayNext: (autoPlayNext) => {
					set({ autoPlayNext });
					refreshNextPreparation();
				},

				hydrateQueue: (queue, currentItemId) => {
					serverSyncEnabled = true;
					if (queueLocallyControlled) {
						scheduleServerSync();
						return;
					}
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

function markLocalQueueControl() {
	if (!serverSyncEnabled) queueLocallyControlled = true;
	serverSyncEnabled = true;
}

function getCurrentItem() {
	const state = usePlayerStore.getState();
	return state.queue.find((item) => item.id === state.currentItemId) ?? null;
}

function directStreamUrl(trackId: string) {
	return `/api/tracks/${trackId}/stream`;
}

function markIntentionalSeek(positionMs: number) {
	intentionalSeekTargetMs = positionMs;
}

function consumeIntentionalSeek(positionMs: number) {
	if (intentionalSeekTargetMs === null) return false;
	if (Math.abs(positionMs - intentionalSeekTargetMs) > SEEK_TARGET_TOLERANCE_MS) return false;
	intentionalSeekTargetMs = null;
	return true;
}

function loadCurrentTrack(autoplay: boolean) {
	const item = getCurrentItem();
	if (!audioElement) return;
	if (!item) {
		stopAudio();
		return;
	}

	audioElement.loop = true;
	audioElement.volume = usePlayerStore.getState().volume;
	audioElement.muted = usePlayerStore.getState().muted;
	audioElement.preload = 'auto';

	const preparedUrl = preparedAudioCache.take(item.track.id);
	if (preparedUrl) {
		applyTrackSource(item, preparedUrl, true, autoplay);
	} else if (audioElement.dataset.trackId !== item.track.id) {
		const ticket = peekStreamTicket(item.track.id);
		applyTrackSource(item, ticket?.url ?? directStreamUrl(item.track.id), false, autoplay);
		void getStreamTicket(item.track.id).catch(() => undefined);
	} else if (autoplay) {
		attemptPlay();
	}

	if (autoplay) prepareNextTrack();
}

function applyTrackSource(item: PlayerQueueItem, sourceUrl: string, objectUrl: boolean, autoplay: boolean) {
	if (!audioElement) return;
	const sourceChanged = audioElement.dataset.sourceUrl !== sourceUrl;
	const trackChanged = audioElement.dataset.trackId !== item.track.id;
	if (!sourceChanged && !trackChanged) {
		if (autoplay) attemptPlay();
		return;
	}

	audioElement.pause();
	audioElement.dataset.trackId = item.track.id;
	audioElement.dataset.sourceUrl = sourceUrl;
	audioElement.src = sourceUrl;
	if (objectUrl) preparedAudioCache.activateObjectUrl(sourceUrl);
	else preparedAudioCache.useExternalSource();
	progressedSinceSource = false;
	intentionalSeekTargetMs = null;
	usePlayerStore.setState({ positionMs: 0, durationMs: item.track.durationMs ?? 0 });
	if (autoplay) attemptPlay();
}

function attemptPlay() {
	if (!audioElement) return;
	configurePlaybackAudioSession();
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
	audioElement.removeAttribute('data-source-url');
	preparedAudioCache.clear();
	progressedSinceSource = false;
	intentionalSeekTargetMs = null;
	updateMediaSession(null, 0, 0);
	setMediaPlaybackState('none');
}

function peekNextIndex(direction: 1 | -1, wrap: boolean) {
	const state = usePlayerStore.getState();
	if (state.queue.length === 0) return -1;
	const current = state.queue.findIndex((item) => item.id === state.currentItemId);
	if (state.shuffle && direction === 1 && state.queue.length > 1) {
		const currentItemId = state.currentItemId;
		if (shuffleNext?.currentItemId === currentItemId) {
			const preparedIndex = state.queue.findIndex((item) => item.id === shuffleNext?.nextItemId);
			if (preparedIndex >= 0 && preparedIndex !== current) return preparedIndex;
		}
		const choices = state.queue.map((_, index) => index).filter((index) => index !== current);
		const next = choices[Math.floor(Math.random() * choices.length)] ?? -1;
		const item = state.queue[next];
		shuffleNext = currentItemId && item ? { currentItemId, nextItemId: item.id } : null;
		return next;
	}
	const next = current + direction;
	if (next >= 0 && next < state.queue.length) return next;
	return wrap ? (next + state.queue.length) % state.queue.length : -1;
}

function advance(direction: 1 | -1, userInitiated: boolean, ended = false) {
	const state = usePlayerStore.getState();
	if (state.repeatMode === 'one' && ended) {
		if (audioElement) {
			markIntentionalSeek(0);
			audioElement.currentTime = 0;
		}
		attemptPlay();
		return;
	}
	const wrap = userInitiated || state.repeatMode === 'all';
	const index = peekNextIndex(direction, wrap);
	if (index < 0) {
		finishAtEnd();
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

function finishAtEnd() {
	if (audioElement) {
		audioElement.pause();
		markIntentionalSeek(0);
		audioElement.currentTime = 0;
	}
	usePlayerStore.setState({ status: 'paused', positionMs: 0, pendingPlay: false });
	setMediaPlaybackState('paused');
}

function refreshNextPreparation() {
	const state = usePlayerStore.getState();
	if (state.status === 'playing' || state.status === 'loading' || state.pendingPlay) prepareNextTrack();
}

function prepareNextTrack() {
	const state = usePlayerStore.getState();
	if (!state.autoPlayNext || state.repeatMode === 'one') return;
	const index = peekNextIndex(1, state.repeatMode === 'all');
	const item = state.queue[index];
	if (!item) return;
	preparedAudioCache.prepare(item.track);
}

function scheduleServerSync() {
	if (!syncImpl || !serverSyncEnabled) return;
	if (syncTimer) clearTimeout(syncTimer);
	syncTimer = setTimeout(() => {
		syncTimer = null;
		syncImpl?.();
	}, 250);
}

function handleLoopWrap() {
	if (wrapTransitionInProgress) return;
	const item = getCurrentItem();
	if (item) {
		telemetry.bufferEvent(item.track, 'ended', item.track.durationMs ?? (audioElement?.currentTime ?? 0) * 1000);
		void telemetry.flush();
	}
	const state = usePlayerStore.getState();
	if (state.repeatMode === 'one') return;
	wrapTransitionInProgress = true;
	try {
		if (!state.autoPlayNext) {
			finishAtEnd();
			return;
		}
		advance(1, false, true);
	} finally {
		wrapTransitionInProgress = false;
	}
}

function handleEnded() {
	const item = getCurrentItem();
	if (!item) return;
	const state = usePlayerStore.getState();
	telemetry.bufferEvent(item.track, 'ended', item.track.durationMs ?? (audioElement?.currentTime ?? 0) * 1000);
	void telemetry.flush();
	if (!state.autoPlayNext) {
		finishAtEnd();
		return;
	}
	advance(1, false, true);
}

function forceReloadCurrentTrack(autoplay: boolean) {
	if (!audioElement) return;
	delete audioElement.dataset.trackId;
	delete audioElement.dataset.sourceUrl;
	loadCurrentTrack(autoplay);
}

function handleAudioError() {
	const item = getCurrentItem();
	if (!item) return;
	const count = retryCounts.get(item.track.id) ?? 0;
	if (count === 0) {
		retryCounts.set(item.track.id, 1);
		forceReloadCurrentTrack(true);
		return;
	}
	retryCounts.delete(item.track.id);
	usePlayerStore.setState({ lastError: 'The stream could not be loaded. Skipping this track.' });
	advance(1, false, true);
}

export function attachPlayerAudio(element: HTMLAudioElement) {
	audioElement = element;
	element.loop = true;
	element.preload = 'auto';
	element.volume = usePlayerStore.getState().volume;
	element.muted = usePlayerStore.getState().muted;
	configurePlaybackAudioSession();

	const installMediaSessionHandlers = () => {
		if (!('mediaSession' in navigator)) return;
		navigator.mediaSession.setActionHandler('play', () => usePlayerStore.getState().play());
		navigator.mediaSession.setActionHandler('pause', () => usePlayerStore.getState().pause());
		navigator.mediaSession.setActionHandler('previoustrack', () => usePlayerStore.getState().previous());
		navigator.mediaSession.setActionHandler('nexttrack', () => usePlayerStore.getState().next());
		navigator.mediaSession.setActionHandler('seekbackward', null);
		navigator.mediaSession.setActionHandler('seekforward', null);
		navigator.mediaSession.setActionHandler('seekto', (details) => {
			if (typeof details.seekTime === 'number') usePlayerStore.getState().seek(details.seekTime * 1000);
		});
	};

	const onPlay = () => {
		const item = getCurrentItem();
		if (item) telemetry.bufferEvent(item.track, 'play', element.currentTime * 1000);
		usePlayerStore.setState({ status: 'playing', pendingPlay: false, lastError: null });
		setMediaPlaybackState('playing');
		prepareNextTrack();
	};
	const onPlaying = () => {
		installMediaSessionHandlers();
		updateMediaSession(getCurrentItem(), usePlayerStore.getState().durationMs, element.currentTime * 1000);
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
		if (positionMs > 250) progressedSinceSource = true;
		usePlayerStore.setState({ positionMs });
		updateMediaSession(getCurrentItem(), usePlayerStore.getState().durationMs, positionMs);
	};
	const onSeeking = () => {
		const positionMs = element.currentTime * 1000;
		if (consumeIntentionalSeek(positionMs)) return;
		const durationMs = Number.isFinite(element.duration) ? element.duration * 1000 : 0;
		const nearStartThresholdMs = Math.min(1_500, durationMs * 0.2);
		if (element.loop && !element.paused && progressedSinceSource && durationMs > 0 && positionMs <= nearStartThresholdMs) {
			handleLoopWrap();
		}
	};
	const onDurationChange = () => {
		const durationMs = Number.isFinite(element.duration) ? element.duration * 1000 : 0;
		const pendingSeekMs = usePlayerStore.getState().pendingSeekMs;
		if (pendingSeekMs !== null && durationMs > 0) {
			const targetMs = Math.min(pendingSeekMs, durationMs);
			markIntentionalSeek(targetMs);
			element.currentTime = targetMs / 1000;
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
	element.addEventListener('playing', onPlaying);
	element.addEventListener('pause', onPause);
	element.addEventListener('timeupdate', onTimeUpdate);
	element.addEventListener('seeking', onSeeking);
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

	installMediaSessionHandlers();
	loadCurrentTrack(false);

	return () => {
		element.removeEventListener('play', onPlay);
		element.removeEventListener('playing', onPlaying);
		element.removeEventListener('pause', onPause);
		element.removeEventListener('timeupdate', onTimeUpdate);
		element.removeEventListener('seeking', onSeeking);
		element.removeEventListener('durationchange', onDurationChange);
		element.removeEventListener('loadedmetadata', onDurationChange);
		element.removeEventListener('ended', handleEnded);
		element.removeEventListener('error', handleAudioError);
		element.removeEventListener('canplay', onCanPlay);
		document.removeEventListener('visibilitychange', onVisibilityChange);
		window.removeEventListener('pagehide', onPageHide);
		clearInterval(flushTimer);
		preparedAudioCache.clear();
		audioElement = null;
	};
}
