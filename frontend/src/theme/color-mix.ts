export function alphaCss(color: string, opacity: number) {
	return `color-mix(in srgb, ${color} ${Math.round(opacity * 100)}%, transparent)`;
}
