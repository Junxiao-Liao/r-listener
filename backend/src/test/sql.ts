import type { SQL } from 'drizzle-orm';
import { SQLiteAsyncDialect } from 'drizzle-orm/sqlite-core';

export function sqlParams(expression: unknown): unknown[] {
	return new SQLiteAsyncDialect().sqlToQuery(expression as SQL).params;
}
