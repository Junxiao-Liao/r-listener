import type { SessionDto } from '../api/client';

const storageKey = 'r-listener-session-snapshot';

export const sessionQueryKey = 'session' as const;

const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === 'object');

const isNullableString = (value: unknown) => value === null || typeof value === 'string';

export const isSessionSnapshot = (value: unknown): value is SessionDto => {
	if (!isRecord(value) || !isRecord(value.user) || !isRecord(value.preferences) || !Array.isArray(value.tenants)) return false;
	return Boolean(
		typeof value.user.id === 'string' &&
		typeof value.user.username === 'string' &&
		typeof value.user.isAdmin === 'boolean' &&
		typeof value.preferences.language === 'string' &&
		isNullableString(value.activeTenantId) &&
		typeof value.sessionExpiresAt === 'string'
	);
};

export function readSessionSnapshot() {
	if (typeof window === 'undefined') return undefined;
	try {
		const stored = window.localStorage.getItem(storageKey);
		const value: unknown = stored ? JSON.parse(stored) : undefined;
		return isSessionSnapshot(value) ? value : undefined;
	} catch {
		return undefined;
	}
}

export function writeSessionSnapshot(session: SessionDto) {
	if (typeof window === 'undefined') return;
	try {
		window.localStorage.setItem(storageKey, JSON.stringify(session));
	} catch {
		return;
	}
}

export function clearSessionSnapshot() {
	if (typeof window === 'undefined') return;
	try {
		window.localStorage.removeItem(storageKey);
	} catch {
		return;
	}
}
