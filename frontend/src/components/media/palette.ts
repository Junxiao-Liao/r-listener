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

function hueToRgb(p: number, q: number, t: number) {
	const shifted = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
	if (shifted < 1 / 6) return p + (q - p) * 6 * shifted;
	if (shifted < 1 / 2) return q;
	if (shifted < 2 / 3) return p + (q - p) * (2 / 3 - shifted) * 6;
	return p;
}

function linearChannel(value: number) {
	return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function hslLuminance(h: number, s: number, l: number) {
	const saturation = s / 100;
	const lightness = l / 100;
	const q = lightness < 0.5 ? lightness * (1 + saturation) : lightness + saturation - lightness * saturation;
	const p = 2 * lightness - q;
	const rgb = [
		hueToRgb(p, q, h / 360 + 1 / 3),
		hueToRgb(p, q, h / 360),
		hueToRgb(p, q, h / 360 - 1 / 3)
	];
	const [red = 0, green = 0, blue = 0] = rgb;
	return 0.2126 * linearChannel(red) + 0.7152 * linearChannel(green) + 0.0722 * linearChannel(blue);
}

function whiteContrast(h: number, s: number, l: number) {
	return 1.05 / (hslLuminance(h, s, l) + 0.05);
}

function contrastLightness(h: number, s: number, lightness: number, minimum: number, target: number): number {
	if (whiteContrast(h, s, lightness) >= target || lightness <= minimum) return lightness;
	return contrastLightness(h, s, lightness - 1, minimum, target);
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
	const lightness = 39 + ((hash >>> 24) % 6);
	const startLightness = contrastLightness(baseHue, saturation, lightness, 24, 3);
	const endSaturation = Math.min(88, saturation + 8);
	const endLightness = contrastLightness(accentHue, endSaturation, Math.max(24, startLightness - 9), 18, 3);
	return {
		hash,
		start: `hsl(${baseHue} ${saturation}% ${startLightness}%)`,
		end: `hsl(${accentHue} ${endSaturation}% ${endLightness}%)`,
		glow: `hsl(${glowHue} 96% 72%)`,
		accent: `hsl(${accentHue} 92% 68%)`
	};
}
