interface AudioSession {
	type: string;
}

interface Navigator {
	readonly audioSession?: AudioSession;
}
