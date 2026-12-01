import { useEffect, useMemo, useState } from 'react';
import { usePlayerStore } from '../../stores/player/player-store';
import { artworkPalette } from '../media/palette';
import { contrastColor, extractDominantColor } from './accent';

const fallbackAccent = '#6366f1';

export function usePlaybackAccent() {
	const queue = usePlayerStore((state) => state.queue);
	const currentItemId = usePlayerStore((state) => state.currentItemId);
	const item = queue.find((entry) => entry.id === currentItemId) ?? null;
	const generatedAccent = useMemo(
		() => (item ? artworkPalette(item.track.id, 'track').accent : fallbackAccent),
		[item?.track.id]
	);
	const [accent, setAccent] = useState(fallbackAccent);

	useEffect(() => {
		let cancelled = false;
		setAccent(generatedAccent);
		if (!item?.track.coverUrl) {
			return () => {
				cancelled = true;
			};
		}
		void extractDominantColor(item.track.coverUrl).then((color) => {
			if (!cancelled && color) setAccent(color);
		});
		return () => {
			cancelled = true;
		};
	}, [generatedAccent, item?.track.coverUrl]);

	useEffect(() => {
		document.documentElement.style.setProperty('--rl-accent', accent);
		document.documentElement.style.setProperty('--rl-accent-contrast', contrastColor(accent));
	}, [accent]);

	return accent;
}
