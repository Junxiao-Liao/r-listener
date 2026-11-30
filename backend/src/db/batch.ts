export const D1_IN_ARRAY_BATCH_SIZE = 90;

export function batchValues<TValue>(
	values: readonly TValue[],
	batchSize = D1_IN_ARRAY_BATCH_SIZE
): TValue[][] {
	if (!Number.isInteger(batchSize) || batchSize < 1) {
		throw new RangeError('batchSize must be a positive integer');
	}

	return Array.from({ length: Math.ceil(values.length / batchSize) }, (_, index) =>
		values.slice(index * batchSize, (index + 1) * batchSize)
	);
}

export async function collectInBatches<TValue, TResult>(
	values: readonly TValue[],
	runBatch: (batch: TValue[]) => PromiseLike<readonly TResult[]>,
	batchSize = D1_IN_ARRAY_BATCH_SIZE
): Promise<TResult[]> {
	const results: TResult[] = [];
	for (const batch of batchValues(values, batchSize)) {
		results.push(...(await runBatch(batch)));
	}
	return results;
}

export async function runInBatches<TValue>(
	values: readonly TValue[],
	runBatch: (batch: TValue[]) => PromiseLike<unknown>,
	batchSize = D1_IN_ARRAY_BATCH_SIZE
): Promise<void> {
	for (const batch of batchValues(values, batchSize)) {
		await runBatch(batch);
	}
}
