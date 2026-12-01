type Rgb = {
	red: number;
	green: number;
	blue: number;
};

type Bucket = {
	count: number;
	red: number;
	green: number;
	blue: number;
	score: number;
};

const cache = new Map<string, Promise<string | null>>();

function luminance({ red, green, blue }: Rgb) {
	return (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
}

function saturation({ red, green, blue }: Rgb) {
	const maximum = Math.max(red, green, blue);
	const minimum = Math.min(red, green, blue);
	return maximum === 0 ? 0 : (maximum - minimum) / maximum;
}

function pixelScore(pixel: Rgb) {
	const brightness = Math.max(pixel.red, pixel.green, pixel.blue) / 255;
	const vividness = saturation(pixel) * (1 - Math.abs(brightness - 0.56));
	const lum = luminance(pixel);
	const edgePenalty = lum < 0.045 || lum > 0.92 ? 0.18 : 1;
	return (0.08 + vividness) * edgePenalty;
}

function bucketKey(pixel: Rgb) {
	return [pixel.red, pixel.green, pixel.blue].map((channel) => Math.floor(channel / 16)).join(':');
}

function addPixel(buckets: Map<string, Bucket>, pixel: Rgb) {
	const key = bucketKey(pixel);
	const score = pixelScore(pixel);
	const bucket = buckets.get(key) ?? { count: 0, red: 0, green: 0, blue: 0, score: 0 };
	bucket.count += 1;
	bucket.red += pixel.red;
	bucket.green += pixel.green;
	bucket.blue += pixel.blue;
	bucket.score += score;
	buckets.set(key, bucket);
}

function bucketRgb(bucket: Bucket): Rgb {
	return {
		red: Math.round(bucket.red / bucket.count),
		green: Math.round(bucket.green / bucket.count),
		blue: Math.round(bucket.blue / bucket.count)
	};
}

function hex(pixel: Rgb) {
	return `#${[pixel.red, pixel.green, pixel.blue].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

function loadImage(url: string) {
	return new Promise<HTMLImageElement>((resolve, reject) => {
		const image = new Image();
		image.crossOrigin = 'anonymous';
		image.decoding = 'async';
		image.onload = () => resolve(image);
		image.onerror = () => reject(new Error('Cover art could not be loaded.'));
		image.src = url;
	});
}

function dominantColor(image: HTMLImageElement) {
	const size = 42;
	const canvas = document.createElement('canvas');
	canvas.width = size;
	canvas.height = size;
	const context = canvas.getContext('2d', { willReadFrequently: true });
	if (!context) return null;
	context.drawImage(image, 0, 0, size, size);
	const data = context.getImageData(0, 0, size, size).data;
	const buckets = new Map<string, Bucket>();
	for (let index = 0; index < data.length; index += 4) {
		const alpha = data[index + 3] ?? 0;
		if (alpha < 170) continue;
		addPixel(buckets, {
			red: data[index] ?? 0,
			green: data[index + 1] ?? 0,
			blue: data[index + 2] ?? 0
		});
	}
	const winner = Array.from(buckets.values())
		.map((bucket) => ({
			bucket,
			weight: (bucket.score / bucket.count) * Math.sqrt(bucket.count)
		}))
		.sort((a, b) => b.weight - a.weight)[0]?.bucket;
	return winner ? hex(bucketRgb(winner)) : null;
}

async function extract(url: string) {
	try {
		return dominantColor(await loadImage(url));
	} catch {
		return null;
	}
}

export function extractDominantColor(url: string) {
	const cached = cache.get(url);
	if (cached) return cached;
	const pending = extract(url);
	cache.set(url, pending);
	return pending;
}

function parseCssColor(color: string): Rgb | null {
	const context = document.createElement('canvas').getContext('2d');
	if (!context) return null;
	context.fillStyle = '#000000';
	context.fillStyle = color;
	const normalized = context.fillStyle;
	const hexMatch = normalized.match(/^#([0-9a-f]{6})$/i);
	if (hexMatch?.[1]) {
		return {
			red: parseInt(hexMatch[1].slice(0, 2), 16),
			green: parseInt(hexMatch[1].slice(2, 4), 16),
			blue: parseInt(hexMatch[1].slice(4, 6), 16)
		};
	}
	const rgbMatch = normalized.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
	if (!rgbMatch) return null;
	return {
		red: Number(rgbMatch[1]),
		green: Number(rgbMatch[2]),
		blue: Number(rgbMatch[3])
	};
}

function linearChannel(value: number) {
	const channel = value / 255;
	return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(pixel: Rgb) {
	return 0.2126 * linearChannel(pixel.red) + 0.7152 * linearChannel(pixel.green) + 0.0722 * linearChannel(pixel.blue);
}

function contrastRatio(first: number, second: number) {
	const lighter = Math.max(first, second);
	const darker = Math.min(first, second);
	return (lighter + 0.05) / (darker + 0.05);
}

export function contrastColor(color: string) {
	const pixel = parseCssColor(color);
	if (!pixel) return '#ffffff';
	const lum = relativeLuminance(pixel);
	return contrastRatio(lum, 0) >= contrastRatio(lum, 1) ? '#09090b' : '#ffffff';
}
