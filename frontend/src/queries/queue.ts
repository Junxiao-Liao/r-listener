import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, parseApiResponse, type QueueStateDto } from '../api/client';
import { configurePlayerQueueSync, usePlayerStore } from '../stores/player/player-store';
import type { PlayerQueueItem } from '../stores/player/types';

export const queueKeys = {
	server: ['queue'] as const
};

function snapshotSync() {
	const state = usePlayerStore.getState();
	void api.queue.sync
		.$put({
			json: {
				items: state.queue.map((item) => ({
					itemId: item.id,
					trackId: item.track.id,
					isCurrent: item.id === state.currentItemId
				}))
			}
		})
		.then((response) => parseApiResponse<QueueStateDto>(response))
		.catch(() => undefined);
}

configurePlayerQueueSync(snapshotSync);

export function useServerQueueBootstrap() {
	const query = useQuery({
		queryKey: queueKeys.server,
		queryFn: () => api.queue.$get().then((response) => parseApiResponse<QueueStateDto>(response)),
		staleTime: 60_000,
		retry: false
	});

	useEffect(() => {
		if (!query.data) return;
		const items: PlayerQueueItem[] = query.data.items.map((item) => ({
			id: item.id,
			track: item.track,
			addedAt: item.addedAt
		}));
		usePlayerStore.getState().hydrateQueue(items, query.data.currentItemId);
	}, [query.data]);
}
