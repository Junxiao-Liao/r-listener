import { api, parseApiResponse } from '../../api/client';
import type { TrackDto } from '../../api/client';

export type PlaybackEventPayload = {
	trackId: string;
	startedAt: string;
	positionMs: number;
	event: 'play' | 'progress' | 'ended';
	playlistId: null;
};

export function createTelemetryController() {
	let buffer: PlaybackEventPayload[] = [];

	function bufferEvent(track: TrackDto, event: PlaybackEventPayload['event'], positionMs: number) {
		buffer.push({
			trackId: track.id,
			startedAt: new Date().toISOString(),
			positionMs: Math.max(0, Math.floor(positionMs)),
			event,
			playlistId: null
		});
	}

	function takeEvents() {
		const events = buffer;
		buffer = [];
		return events;
	}

	async function flush() {
		const events = takeEvents();
		if (events.length === 0) return;
		try {
			await parseApiResponse<undefined>(
				await api['playback-events'].$post({ json: { events: events as never } })
			);
		} catch {
			buffer = [...events, ...buffer].slice(-100);
		}
	}

	function beacon() {
		const events = takeEvents();
		if (events.length === 0 || typeof navigator.sendBeacon !== 'function') return;
		const body = JSON.stringify({ events });
		const sent = navigator.sendBeacon(
			'/api/playback-events',
			new Blob([body], { type: 'application/json' })
		);
		if (!sent) buffer = [...events, ...buffer].slice(-100);
	}

	return { bufferEvent, flush, beacon };
}
