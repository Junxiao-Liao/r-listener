import type { TrackDto } from '../../api/client';
import { getStreamTicket } from './stream-tickets';

type PreparedAudio = {
	trackId: string;
	url: string;
};

type PendingPreparation = {
	trackId: string;
	generation: number;
};

export type PreparedAudioCache = {
	prepare(track: TrackDto): void;
	take(trackId: string): string | null;
	activateObjectUrl(url: string): void;
	useExternalSource(): void;
	clear(): void;
};

async function fetchPreparedAudio(track: TrackDto): Promise<PreparedAudio | null> {
	try {
		const ticket = await getStreamTicket(track.id);
		const response = await fetch(ticket.url, { credentials: 'include' });
		if (!response.ok) return null;
		const blob = await response.blob();
		if (blob.size === 0) return null;
		return {
			trackId: track.id,
			url: URL.createObjectURL(blob)
		};
	} catch {
		return null;
	}
}

export function createPreparedAudioCache(): PreparedAudioCache {
	let prepared: PreparedAudio | null = null;
	let pending: PendingPreparation | null = null;
	let activeObjectUrl: string | null = null;
	let generation = 0;

	function revoke(url: string) {
		URL.revokeObjectURL(url);
	}

	function discardPrepared() {
		if (prepared) revoke(prepared.url);
		prepared = null;
	}

	return {
		prepare: (track) => {
			if (prepared?.trackId === track.id || pending?.trackId === track.id) return;
			generation += 1;
			discardPrepared();
			const preparation: PendingPreparation = { trackId: track.id, generation };
			pending = preparation;
			void fetchPreparedAudio(track).then((result) => {
				if (pending === preparation) pending = null;
				if (!result) return;
				if (preparation.generation !== generation) {
					revoke(result.url);
					return;
				}
				prepared = result;
			});
		},

		take: (trackId) => {
			if (!prepared || prepared.trackId !== trackId) return null;
			const result = prepared;
			prepared = null;
			return result.url;
		},

		activateObjectUrl: (url) => {
			if (activeObjectUrl && activeObjectUrl !== url) revoke(activeObjectUrl);
			activeObjectUrl = url;
		},

		useExternalSource: () => {
			if (activeObjectUrl) revoke(activeObjectUrl);
			activeObjectUrl = null;
		},

		clear: () => {
			generation += 1;
			pending = null;
			discardPrepared();
			if (activeObjectUrl) revoke(activeObjectUrl);
			activeObjectUrl = null;
		}
	};
}

export const preparedAudioCache = createPreparedAudioCache();
