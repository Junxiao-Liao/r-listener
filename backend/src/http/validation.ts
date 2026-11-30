import type { Context } from 'hono';
import { zValidator } from '@hono/zod-validator';
import type { z } from 'zod';
import { fieldsFromZodError, validationError } from './api-error';

export function apiValidationHook(
	result: { success: true } | { success: false; error: Parameters<typeof fieldsFromZodError>[0] }
): void {
	if (!result.success) {
		throw validationError(fieldsFromZodError(result.error));
	}
}

export function jsonValidator<T extends z.ZodType>(schema: T) {
	return zValidator('json', schema, apiValidationHook);
}

export function queryValidator<T extends z.ZodType>(schema: T) {
	return zValidator('query', schema, apiValidationHook);
}

export function formValidator<T extends z.ZodType>(schema: T) {
	return zValidator('form', schema, apiValidationHook);
}

export async function parseJsonBody<T>(
	c: Context,
	schema: z.ZodType<T>
): Promise<T> {
	let payload: unknown;

	try {
		payload = await c.req.json();
	} catch {
		throw validationError({ _: 'Request body must be valid JSON.' });
	}

	const result = schema.safeParse(payload);
	if (!result.success) {
		throw validationError(fieldsFromZodError(result.error));
	}

	return result.data;
}

export function parseQuery<T>(c: Context, schema: z.ZodType<T>): T {
	const result = schema.safeParse(c.req.query());
	if (!result.success) {
		throw validationError(fieldsFromZodError(result.error));
	}

	return result.data;
}
