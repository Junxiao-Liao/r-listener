import type { Db } from '../db';
import type { Id } from '../shared/shared.type';
import { createId } from '../shared/id';
import { apiError, validationError } from '../http/api-error';
import { decodeBase64Cursor, encodeBase64Cursor } from '../shared/cursor';
import type { CreateTrackInput, FinalizeTrackInput, LyricsInput, TrackQuery, UpdateTrackInput } from './tracks.dto';
import type { TracksRepository } from './tracks.repository';
import { createTracksRepository } from './tracks.repository';
import type { LyricsStatus, TrackDto, TrackListPage } from './tracks.type';
import { resolveRangeHeader, type ByteRange } from './stream-range';
import { Lrc } from 'lrc-kit';

const MAX_AUDIO_BYTES = 100 * 1024 * 1024;
const MAX_COVER_BYTES = 10 * 1024 * 1024;

const SUPPORTED_MIME_TYPES = new Set([
	'audio/mpeg',
	'audio/mp4',
	'audio/mp3',
	'audio/flac',
	'audio/x-flac',
	'audio/wav',
	'audio/wave',
	'audio/x-wav',
	'audio/x-pn-wav',
	'audio/aac',
	'audio/x-m4a'
]);

const SUPPORTED_COVER_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const COVER_MIME_TO_EXT: Record<string, string> = {
	'image/jpeg': 'jpg',
	'image/png': 'png',
	'image/webp': 'webp'
};

const MIME_TO_EXT: Record<string, string> = {
	'audio/mpeg': 'mp3',
	'audio/mp4': 'm4a',
	'audio/mp3': 'mp3',
	'audio/flac': 'flac',
	'audio/x-flac': 'flac',
	'audio/wav': 'wav',
	'audio/wave': 'wav',
	'audio/x-wav': 'wav',
	'audio/x-pn-wav': 'wav',
	'audio/aac': 'aac',
	'audio/x-m4a': 'm4a'
};

const EXT_TO_MIME: Record<string, string> = {
	mp3: 'audio/mpeg',
	mp4: 'audio/mp4',
	m4a: 'audio/mp4',
	m4b: 'audio/mp4',
	flac: 'audio/flac',
	wav: 'audio/wav',
	aac: 'audio/aac'
};

export type TrackStreamResult =
	| { type: 'full'; object: R2ObjectBody; totalSize: number }
	| { type: 'range'; object: R2ObjectBody; range: ByteRange; totalSize: number }
	| { type: 'unsatisfiable'; totalSize: number };

export type TracksService = {
	listTracks(input: ListServiceInput): Promise<TrackListPage>;
	getTrack(trackId: Id<'track'>, tenantId: Id<'tenant'>): Promise<TrackDto | null>;
	createTrack(input: CreateTrackServiceInput): Promise<TrackDto>;
	getCover(input: StreamInput): Promise<R2ObjectBody>;
	finalizeTrack(input: FinalizeServiceInput): Promise<TrackDto>;
	updateTrack(input: UpdateTrackServiceInput): Promise<TrackDto>;
	setLyrics(input: SetLyricsServiceInput): Promise<TrackDto>;
	clearLyrics(trackId: Id<'track'>, tenantId: Id<'tenant'>): Promise<TrackDto>;
	softDeleteTrack(trackId: Id<'track'>, tenantId: Id<'tenant'>): Promise<TrackDto | null>;
	getStream(input: StreamInput): Promise<TrackStreamResult>;
};

export type UploadFile = {
	type: string;
	size: number;
	name: string;
	stream(): ReadableStream;
	arrayBuffer(): Promise<ArrayBuffer>;
};

export type ListServiceInput = {
	tenantId: Id<'tenant'>;
	isEditor: boolean;
	query: TrackQuery;
};

export type CreateTrackServiceInput = {
	tenantId: Id<'tenant'>;
	uploaderId: Id<'user'>;
	file: UploadFile;
	coverFile?: UploadFile | undefined;
	metadata: CreateTrackInput;
};

export type FinalizeServiceInput = {
	trackId: Id<'track'>;
	tenantId: Id<'tenant'>;
	input: FinalizeTrackInput;
};

export type UpdateTrackServiceInput = {
	trackId: Id<'track'>;
	tenantId: Id<'tenant'>;
	input: UpdateTrackInput;
};

export type SetLyricsServiceInput = {
	trackId: Id<'track'>;
	tenantId: Id<'tenant'>;
	input: LyricsInput;
};

export type StreamInput = {
	trackId: Id<'track'>;
	tenantId: Id<'tenant'>;
	rangeHeader?: string | undefined;
};

export type TracksServiceDependencies = {
	tracksRepository: TracksRepository;
	r2: R2Bucket;
	now?: () => Date;
	computeHash?: (buffer: ArrayBuffer) => Promise<string>;
};

export function createTracksService(deps: TracksServiceDependencies): TracksService {
	const now = deps.now ?? (() => new Date());
	const computeHash = deps.computeHash ?? defaultComputeHash;

	const storeCover = async (file: UploadFile): Promise<string> => {
		const contentType = resolveCoverContentType(file);
		if (file.size > MAX_COVER_BYTES) {
			throw apiError(413, 'payload_too_large', 'Cover image exceeds maximum size of 10 MB.');
		}
		if (file.size === 0) {
			throw apiError(400, 'upload_missing', 'Cover image is empty.');
		}

		const buffer = await file.arrayBuffer();
		const hash = await computeHash(buffer);
		const key = `covers/${hash}.${COVER_MIME_TO_EXT[contentType]}`;
		const existing = await deps.r2.head(key);
		if (!existing) {
			await deps.r2.put(key, buffer, {
				httpMetadata: { contentType }
			});
		}
		return key;
	};

	return {
		listTracks: async (input) => {
			if (input.query.includePending && !input.isEditor) {
				throw apiError(403, 'insufficient_role', 'Editor role required to view pending uploads.');
			}

			const offset = input.query.cursor ? decodeTrackOffset(input.query.cursor, input.query) : 0;
			const page = await deps.tracksRepository.listTracks({
				tenantId: input.tenantId,
				q: input.query.q || undefined,
				includePending: input.query.includePending,
				sort: input.query.sort,
				limit: input.query.limit,
				offset
			});

			return {
				items: page.items,
				nextCursor: page.hasMore
					? encodeTrackCursor(input.query, offset + input.query.limit)
					: null
			};
		},

		getTrack: async (trackId, tenantId) => {
			return deps.tracksRepository.findById(trackId, tenantId);
		},

		createTrack: async (input) => {
			const contentType = resolveContentType(input.file);

			if (input.file.size > MAX_AUDIO_BYTES) {
				throw apiError(413, 'payload_too_large', 'Audio file exceeds maximum size of 100 MB.');
			}

			if (input.file.size === 0) {
				throw apiError(400, 'upload_missing', 'Audio file is empty.');
			}

			const buffer = await input.file.arrayBuffer();
			const hash = await computeHash(buffer);
			const ext = MIME_TO_EXT[contentType] ?? (getExt(input.file.name) || 'bin');
			const r2Key = `audio/${hash}.${ext}`;

			const existing = await deps.r2.head(r2Key);
			if (!existing) {
				await deps.r2.put(r2Key, buffer, {
					httpMetadata: { contentType }
				});
			}

			const coverR2Key = input.coverFile ? await storeCover(input.coverFile) : null;
			const trackId = createId('trk_') as Id<'track'>;
			const title = input.metadata.title || deriveTitleFromFilename(input.file.name);
			const now_ = now();

			const track = await deps.tracksRepository.createTrack({
				id: trackId,
				tenantId: input.tenantId,
				uploaderId: input.uploaderId,
				title,
				artistNames: input.metadata.artistNames,
				album: input.metadata.album ?? null,
				contentType,
				sizeBytes: input.file.size,
				audioHash: hash,
				audioR2Key: r2Key,
				coverR2Key,
				now: now_
			});

			return track;
		},

		finalizeTrack: async (input) => {
			const track = await deps.tracksRepository.findRowById(input.trackId, input.tenantId);
			if (!track) {
				throw apiError(404, 'track_not_found', 'Track not found.');
			}

			if (track.status === 'ready') {
				throw apiError(409, 'track_already_finalized', 'Track has already been finalized.');
			}

			const r2Object = await deps.r2.head(track.audioR2Key);
			if (!r2Object) {
				throw apiError(400, 'upload_missing', 'Audio file not found in storage. Please re-upload.');
			}

			const lyricsLrc = input.input.lyricsLrc ?? null;
			const lyricsStatus = parseLyricsStatus(lyricsLrc);
			const now_ = now();

			return deps.tracksRepository.finalizeTrack({
				trackId: input.trackId,
				tenantId: input.tenantId,
				durationMs: input.input.durationMs,
				lyricsLrc,
				lyricsStatus,
				trackNumber: input.input.trackNumber ?? null,
				genre: input.input.genre ?? null,
				year: input.input.year ?? null,
				now: now_
			});
		},

		updateTrack: async (input) => {
			const existing = await deps.tracksRepository.findRowById(input.trackId, input.tenantId);
			if (!existing) {
				throw apiError(404, 'track_not_found', 'Track not found.');
			}

			return deps.tracksRepository.updateTrack({
				trackId: input.trackId,
				tenantId: input.tenantId,
				patch: input.input,
				now: now()
			});
		},

		setLyrics: async (input) => {
			const existing = await deps.tracksRepository.findRowById(input.trackId, input.tenantId);
			if (!existing) {
				throw apiError(404, 'track_not_found', 'Track not found.');
			}

			const lyricsStatus = parseLyricsStatus(input.input.lyricsLrc);

			return deps.tracksRepository.setLyrics({
				trackId: input.trackId,
				tenantId: input.tenantId,
				lyricsLrc: input.input.lyricsLrc,
				lyricsStatus,
				now: now()
			});
		},

		clearLyrics: async (trackId, tenantId) => {
			const existing = await deps.tracksRepository.findRowById(trackId, tenantId);
			if (!existing) {
				throw apiError(404, 'track_not_found', 'Track not found.');
			}

			return deps.tracksRepository.clearLyrics(trackId, tenantId, now());
		},

		softDeleteTrack: async (trackId, tenantId) => {
			const existing = await deps.tracksRepository.findRowById(trackId, tenantId);
			if (!existing) {
				throw apiError(404, 'track_not_found', 'Track not found.');
			}

			return deps.tracksRepository.softDelete(trackId, tenantId, now());
		},

		getCover: async (input) => {
			const track = await deps.tracksRepository.findRowById(input.trackId, input.tenantId);
			if (!track?.coverR2Key) {
				throw apiError(404, 'cover_not_found', 'Cover image not found.');
			}

			const object = await deps.r2.get(track.coverR2Key);
			if (!object) {
				throw apiError(404, 'cover_not_found', 'Cover image not found.');
			}

			return object;
		},

		getStream: async (input) => {
			const track = await deps.tracksRepository.findRowById(input.trackId, input.tenantId);
			if (!track) {
				throw apiError(404, 'track_not_found', 'Track not found.');
			}

			if (track.status !== 'ready') {
				throw apiError(404, 'track_not_ready', 'Track is not ready for streaming.');
			}

			const totalSize = track.sizeBytes;
			const resolution = resolveRangeHeader(input.rangeHeader, totalSize);
			if (resolution.type === 'unsatisfiable') return { type: 'unsatisfiable', totalSize };

			const r2Options: R2GetOptions = {};
			if (resolution.type === 'satisfiable') {
				r2Options.range = {
					offset: resolution.range.offset,
					length: resolution.range.length
				};
			}

			const object = await deps.r2.get(track.audioR2Key, r2Options);
			if (!object) {
				throw apiError(404, 'track_not_found', 'Audio file not found.');
			}

			if (resolution.type === 'satisfiable') {
				return { type: 'range', object, range: resolution.range, totalSize };
			}
			return { type: 'full', object, totalSize };
		}
	};
}

type TrackCursorPayload = {
	v: 1;
	q: string | null;
	includePending: boolean;
	sort: TrackQuery['sort'];
	offset: number;
};

function encodeTrackCursor(query: TrackQuery, offset: number): string {
	return encodeBase64Cursor({
		v: 1,
		q: query.q ?? null,
		includePending: query.includePending,
		sort: query.sort,
		offset
	} satisfies TrackCursorPayload);
}

function decodeTrackOffset(cursor: string, query: TrackQuery): number {
	let payload: TrackCursorPayload;
	try {
		payload = decodeBase64Cursor<TrackCursorPayload>(cursor);
	} catch {
		throw validationError({ cursor: 'Invalid cursor.' });
	}

	const matchesQuery =
		payload.v === 1 &&
		payload.q === (query.q ?? null) &&
		payload.includePending === query.includePending &&
		payload.sort === query.sort &&
		Number.isInteger(payload.offset) &&
		payload.offset >= 0;

	if (!matchesQuery) {
		throw validationError({ cursor: 'Invalid cursor.' });
	}

	return payload.offset;
}

export function createTracksServiceForDb(db: Db, r2: R2Bucket): TracksService {
	return createTracksService({
		tracksRepository: createTracksRepository(db),
		r2
	});
}

async function defaultComputeHash(buffer: ArrayBuffer): Promise<string> {
	const digest = await crypto.subtle.digest('SHA-256', buffer);
	return bufferToHex(new Uint8Array(digest));
}

function bufferToHex(bytes: Uint8Array): string {
	let hex = '';
	for (let i = 0; i < bytes.length; i++) {
		hex += bytes[i]!.toString(16).padStart(2, '0');
	}
	return hex;
}

function getExt(name: string): string {
	const i = name.lastIndexOf('.');
	return i >= 0 ? name.slice(i + 1).toLowerCase() : '';
}

function resolveCoverContentType(file: UploadFile): string {
	if (SUPPORTED_COVER_MIME_TYPES.has(file.type)) return file.type;
	throw apiError(
		415,
		'unsupported_media_type',
		`Cover image format ${file.type || 'unknown'} is not supported.`
	);
}

function resolveContentType(file: UploadFile): string {
	if (SUPPORTED_MIME_TYPES.has(file.type)) return file.type;
	if (file.type && file.type !== 'application/octet-stream') {
		throw apiError(
			415,
			'unsupported_media_type',
			`Audio format ${file.type} is not supported.`
		);
	}
	const ext = getExt(file.name);
	if (ext in EXT_TO_MIME) return EXT_TO_MIME[ext]!;
	throw apiError(
		415,
		'unsupported_media_type',
		`Audio format ${file.type || 'unknown'} is not supported.`
	);
}

function deriveTitleFromFilename(filename: string): string {
	const dotIndex = filename.lastIndexOf('.');
	return dotIndex > 0 ? filename.slice(0, dotIndex) : filename;
}

function parseLyricsStatus(lyricsLrc: string | null): LyricsStatus {
	if (!lyricsLrc || lyricsLrc.trim().length === 0) return 'none';

	const lrc = Lrc.parse(lyricsLrc);

	if (lrc.lyrics.length > 0) return 'synced';

	const metadataRe = /^\[[A-Za-z]+:[^\]]*\]$/;
	const lines = lyricsLrc.split('\n');
	let hasValidText = false;
	let hasBracketOnlyLines = false;

	for (const rawLine of lines) {
		const line = rawLine.trim();
		if (line.length === 0) continue;
		if (metadataRe.test(line)) continue;

		const bracketEnd = line.indexOf(']');
		if (line.startsWith('[') && bracketEnd >= 0) {
			const afterBracket = line.slice(bracketEnd + 1).trim();
			if (afterBracket.length === 0) {
				hasBracketOnlyLines = true;
				continue;
			}
		}
		hasValidText = true;
	}

	if (hasValidText) return 'plain';
	if (hasBracketOnlyLines) return 'invalid';
	return 'none';
}
