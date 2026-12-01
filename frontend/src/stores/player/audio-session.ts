export function configurePlaybackAudioSession() {
	if (!('audioSession' in navigator) || !navigator.audioSession) return;
	try {
		navigator.audioSession.type = 'playback';
	} catch {
		return;
	}
}
