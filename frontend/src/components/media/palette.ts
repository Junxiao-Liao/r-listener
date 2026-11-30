export type ArtworkKind = 'track' | 'artist' | 'playlist';

export type ArtworkPalette = {
	hash: number;
	start: string;
	end: string;
	glow: string;
	accent: string;
};

function hue(value: number) {
	return ((value % 360) + 360) % 360;
}

export function stableHash(value: string) {
	let hash = 2166136261;
	for (const character of value) {
		hash ^= character.codePointAt(0) ?? 0;
		hash = Math.imul(hash, 16777619);
	}
	return hash >>> 0;
}

export function artworkPalette(seed: string, kind: ArtworkKind): ArtworkPalette {
	const hash = stableHash(`${kind}:${seed.trim().toLowerCase()}`);
	const baseHue = hue(hash % 360);
	const accentHue = hue(baseHue + 42 + ((hash >>> 8) % 96));
	const glowHue = hue(accentHue + 24 + ((hash >>> 12) % 42));
	const saturation = 68 + ((hash >>> 16) % 18);
	const lightness = 40 + ((hash >>> 24) % 9);
	return {
		hash,
		start: `hsl(${baseHue} ${saturation}% ${lightness + 9}%)`,
		end: `hsl(${accentHue} ${Math.min(88, saturation + 8)}% ${Math.max(29, lightness - 7)}%)`,
		glow: `hsl(${glowHue} 96% 72%)`,
		accent: `hsl(${accentHue} 92% 68%)`
	};
}
