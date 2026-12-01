import { useEffect, useRef } from 'react';
import { attachPlayerAudio } from '../../stores/player/player-store';

export function PlayerAudio() {
	const ref = useRef<HTMLAudioElement | null>(null);

	useEffect(() => {
		const element = ref.current;
		if (!element) return undefined;
		return attachPlayerAudio(element);
	}, []);

	return <audio ref={ref} preload="auto" loop style={{ display: 'none' }} />;
}
