export const alphabet = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ');

export function alphaKey(label: string) {
	const first = Array.from(label.normalize('NFKD').trim())[0]?.toUpperCase();
	return first && /^[A-Z]$/.test(first) ? first : '#';
}

export function alphaLeaders<T>(items: readonly T[], label: (item: T) => string) {
	const seen = new Set<string>();
	return items.map((item) => {
		const key = alphaKey(label(item));
		if (seen.has(key)) return null;
		seen.add(key);
		return key;
	});
}

export function alphaAnchorId(scope: string, letter: string) {
	return `${scope}-alpha-${letter === '#' ? 'other' : letter}`;
}

export function optionalAlphaAnchorId(scope: string, letter: string | null | undefined) {
	return letter ? alphaAnchorId(scope, letter) : undefined;
}

export function presentLetters<T>(items: readonly T[], label: (item: T) => string) {
	return new Set(items.map((item) => alphaKey(label(item))));
}

export function scrollToAlphaAnchor(scope: string, letter: string) {
	const element = document.getElementById(alphaAnchorId(scope, letter));
	if (!element) return false;
	const top = element.getBoundingClientRect().top + window.scrollY - 148;
	window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
	return true;
}
