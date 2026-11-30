import { Lrc } from 'lrc-kit';

export type LrcLine = {
	timeMs: number;
	text: string;
};

export function parseSyncedLrc(input: string): LrcLine[] {
	return Lrc.parse(input).lyrics
		.map((line) => ({ timeMs: line.timestamp * 1000, text: line.content }))
		.sort((a, b) => a.timeMs - b.timeMs);
}

export function activeLineIndex(lines: readonly LrcLine[], currentMs: number): number {
	let active = -1;
	for (const [index, line] of lines.entries()) {
		if (line.timeMs <= currentMs) active = index;
		else break;
	}
	return active;
}
