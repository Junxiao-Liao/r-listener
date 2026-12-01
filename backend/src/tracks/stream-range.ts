export type ByteRange = {
	offset: number;
	length: number;
	end: number;
};

export type RangeResolution =
	| { type: 'none' }
	| { type: 'satisfiable'; range: ByteRange }
	| { type: 'unsatisfiable' };

export function resolveRangeHeader(header: string | undefined, totalSize: number): RangeResolution {
	if (!header) return { type: 'none' };
	const match = header.trim().match(/^bytes=(\d*)-(\d*)$/);
	if (!match || match[1] === '' && match[2] === '' || totalSize <= 0) return { type: 'unsatisfiable' };

	if (match[1] === '') {
		const suffixLength = Number(match[2]);
		if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) return { type: 'unsatisfiable' };
		const offset = Math.max(0, totalSize - suffixLength);
		const end = totalSize - 1;
		return { type: 'satisfiable', range: { offset, length: end - offset + 1, end } };
	}

	const offset = Number(match[1]);
	if (!Number.isSafeInteger(offset) || offset < 0 || offset >= totalSize) return { type: 'unsatisfiable' };
	const requestedEnd = match[2] === '' ? totalSize - 1 : Number(match[2]);
	if (!Number.isSafeInteger(requestedEnd) || requestedEnd < offset) return { type: 'unsatisfiable' };
	const end = Math.min(requestedEnd, totalSize - 1);
	return { type: 'satisfiable', range: { offset, length: end - offset + 1, end } };
}
