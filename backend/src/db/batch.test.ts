import { describe, expect, it, vi } from 'vitest';
import { batchValues, collectInBatches, D1_IN_ARRAY_BATCH_SIZE, runInBatches } from './batch';

describe('batchValues', () => {
	it('uses a conservative default batch size below the D1 bound-parameter limit', () => {
		expect(D1_IN_ARRAY_BATCH_SIZE).toBeLessThanOrEqual(100);
	});

	it('splits values into ordered batches', () => {
		const values = Array.from({ length: 205 }, (_, index) => index);

		const batches = batchValues(values);

		expect(batches.map((batch) => batch.length)).toEqual([90, 90, 25]);
		expect(batches.flat()).toEqual(values);
	});

	it('rejects invalid batch sizes', () => {
		expect(() => batchValues([1], 0)).toThrow(RangeError);
		expect(() => batchValues([1], 1.5)).toThrow(RangeError);
	});
});

describe('collectInBatches', () => {
	it('collects batch results in input order', async () => {
		const runBatch = vi.fn(async (batch: number[]) => batch.map((value) => value * 2));

		const result = await collectInBatches([1, 2, 3, 4, 5], runBatch, 2);

		expect(result).toEqual([2, 4, 6, 8, 10]);
		expect(runBatch.mock.calls).toEqual([[[1, 2]], [[3, 4]], [[5]]]);
	});

	it('does not invoke the batch runner for empty input', async () => {
		const runBatch = vi.fn(async () => [1]);

		const result = await collectInBatches([], runBatch);

		expect(result).toEqual([]);
		expect(runBatch).not.toHaveBeenCalled();
	});
});

describe('runInBatches', () => {
	it('runs each batch in input order', async () => {
		const runBatch = vi.fn(async () => undefined);

		await runInBatches([1, 2, 3, 4, 5], runBatch, 2);

		expect(runBatch.mock.calls).toEqual([[[1, 2]], [[3, 4]], [[5]]]);
	});

	it('does not invoke the batch runner for empty input', async () => {
		const runBatch = vi.fn(async () => undefined);

		await runInBatches([], runBatch);

		expect(runBatch).not.toHaveBeenCalled();
	});
});
