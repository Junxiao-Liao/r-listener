export type Language = 'en' | 'zh';

export const supportedLanguages: readonly Language[] = ['en', 'zh'];

export function isLanguage(value: unknown): value is Language {
	return typeof value === 'string' && supportedLanguages.includes(value as Language);
}

function readLocaleCookie(): string | null {
	const entry = document.cookie.split('; ').find((part) => part.startsWith('PARAGLIDE_LOCALE='));
	return entry ? decodeURIComponent(entry.slice('PARAGLIDE_LOCALE='.length)) : null;
}

export function detectInitialLanguage(): Language {
	const cookie = readLocaleCookie();
	if (isLanguage(cookie)) return cookie;
	for (const locale of navigator.languages ?? [navigator.language]) {
		const base = locale.split('-')[0];
		if (isLanguage(base)) return base;
	}
	return 'en';
}

export function persistLanguage(language: Language) {
	document.cookie = `PARAGLIDE_LOCALE=${encodeURIComponent(language)}; path=/; max-age=31536000; samesite=lax`;
	document.documentElement.lang = language;
}
