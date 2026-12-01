import type { Id } from '../shared/shared.type';

export const STREAM_TICKET_TTL_SECONDS = 15 * 60;

export type StreamTicketPayload = {
	tenantId: Id<'tenant'>;
	trackId: Id<'track'>;
	expiresAtSeconds: number;
};

function utf8(value: string): ArrayBuffer {
	const bytes = new TextEncoder().encode(value);
	return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

function payloadBytes(input: StreamTicketPayload): ArrayBuffer {
	return utf8(`v1\n${input.tenantId}\n${input.trackId}\n${input.expiresAtSeconds}`);
}

function hex(bytes: ArrayBuffer): string {
	return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function sign(secret: string, input: StreamTicketPayload): Promise<string> {
	const key = await crypto.subtle.importKey(
		'raw',
		utf8(secret),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign']
	);
	return hex(await crypto.subtle.sign('HMAC', key, payloadBytes(input)));
}

function constantTimeEqual(left: string, right: string): boolean {
	if (left.length !== right.length) return false;
	let difference = 0;
	for (let index = 0; index < left.length; index += 1) {
		difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
	}
	return difference === 0;
}

export function createStreamTicketPayload(
	tenantId: Id<'tenant'>,
	trackId: Id<'track'>,
	now = new Date()
): StreamTicketPayload {
	return {
		tenantId,
		trackId,
		expiresAtSeconds: Math.floor(now.getTime() / 1000) + STREAM_TICKET_TTL_SECONDS
	};
}

export async function signStreamTicket(secret: string, input: StreamTicketPayload): Promise<string> {
	return sign(secret, input);
}

export async function verifyStreamTicket(
	secret: string,
	input: StreamTicketPayload & { signature: string },
	now = new Date()
): Promise<boolean> {
	if (!Number.isSafeInteger(input.expiresAtSeconds)) return false;
	if (input.expiresAtSeconds <= Math.floor(now.getTime() / 1000)) return false;
	const expected = await sign(secret, input);
	return constantTimeEqual(expected, input.signature);
}
