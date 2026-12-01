import type { TrackDto } from '../../api/client';
import { getStreamTicket, peekStreamTicket } from './stream-tickets';

export function prepareAudioStream(track: TrackDto) {
	void getStreamTicket(track.id).catch(() => undefined);
}

export function preparedAudioStreamUrl(track: TrackDto) {
	return peekStreamTicket(track.id)?.url ?? null;
}
