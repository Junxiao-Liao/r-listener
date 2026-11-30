import type { StorageManager } from '@mui/system/cssVars';

const cookieKey = 'r-listener-theme';

function readCookie(): string | null {
	const entry = document.cookie.split('; ').find((part) => part.startsWith(`${cookieKey}=`));
	return entry ? decodeURIComponent(entry.slice(cookieKey.length + 1)) : null;
}

function writeCookie(value: string) {
	document.cookie = `${cookieKey}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`;
}

export const modeStorageManager: StorageManager = ({ key, storageWindow }) => ({
	get(defaultValue) {
		const local = storageWindow?.localStorage.getItem(key);
		return local ?? readCookie() ?? defaultValue;
	},
	set(value) {
		storageWindow?.localStorage.setItem(key, String(value));
		writeCookie(String(value));
	},
	subscribe(handler) {
		const listener = (event: StorageEvent) => {
			if (event.key === key) handler(event.newValue);
		};
		storageWindow?.addEventListener('storage', listener);
		return () => storageWindow?.removeEventListener('storage', listener);
	}
});
