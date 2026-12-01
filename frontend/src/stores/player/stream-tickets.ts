import { api, parseApiResponse } from '../../api/client';

type StreamTicketDto = {
	url: string;
	expiresAt: string;
};

export type StreamTicket = {
	url: string;
	expiresAtMs: number;
};

const EXPIRY_MARGIN_MS = 15_000;
const tickets = new Map<string, StreamTicket>();
const pending = new Map<string, Promise<StreamTicket>>();

async function requestStreamTicket(trackId: string): Promise<StreamTicket> {
	const dto = await api.tracks[':id']['stream-ticket']
		.$get({ param: { id: trackId } })
		.then((response) => parseApiResponse<StreamTicketDto>(response));
	return {
		url: dto.url,
		expiresAtMs: new Date(dto.expiresAt).getTime()
	};
}

function usable(ticket: StreamTicket | undefined): ticket is StreamTicket {
	return Boolean(ticket && ticket.expiresAtMs - Date.now() > EXPIRY_MARGIN_MS);
}

export function peekStreamTicket(trackId: string): StreamTicket | null {
	const cached = tickets.get(trackId);
	return usable(cached) ? cached : null;
}

export function getStreamTicket(trackId: string): Promise<StreamTicket> {
	const cached = peekStreamTicket(trackId);
	if (cached) return Promise.resolve(cached);
	const existing = pending.get(trackId);
	if (existing) return existing;

	const request = requestStreamTicket(trackId);
	pending.set(trackId, request);
	return request.then(
		(ticket) => {
			pending.delete(trackId);
			tickets.set(trackId, ticket);
			return ticket;
		},
		(error: unknown) => {
			pending.delete(trackId);
			throw error;
		}
	);
}
