import type { TrackDto } from '../../api/client';

export type PlayerQueueItem = {
	id: string;
	track: TrackDto;
	addedAt: string;
};

export type PlayerStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';
export type RepeatMode = 'off' | 'all' | 'one';
