import { describe, expect, it, vi } from 'vitest';
import type { Db } from '../db';
import type { Id } from '../shared/shared.type';
import { sqlParams } from '../test/sql';
import { createAdminRepository } from './admin.repository';

describe('admin repository', () => {
	it('adds an active membership exclusion subquery when listing users', async () => {
		const db = createListDb();
		const repository = createAdminRepository(db as unknown as Db);

		await repository.listUsers({
			limit: 10,
			cursor: undefined,
			q: undefined,
			includeInactive: false,
			excludeTenantId: 'tnt_a' as Id<'tenant'>
		});

		expect(db.select).toHaveBeenCalledTimes(2);
		expect(db.queries[0]?.where).toHaveBeenCalled();
		expect(db.queries[1]?.offset).toHaveBeenCalledWith(0);
	});

	it('adds an active membership exclusion subquery when listing tenants', async () => {
		const db = createListDb();
		const repository = createAdminRepository(db as unknown as Db);

		await repository.listTenants({
			limit: 10,
			cursor: undefined,
			q: undefined,
			excludeUserId: 'usr_a' as Id<'user'>
		});

		expect(db.select).toHaveBeenCalledTimes(2);
		expect(db.queries[0]?.where).toHaveBeenCalled();
		expect(db.queries[1]?.offset).toHaveBeenCalledWith(0);
	});

	it('batches workspace count lookups so each query stays within the D1 bound-parameter limit', async () => {
		const userRows = Array.from({ length: 205 }, (_, index) => userRow(index));
		const fixture = createUserListWithCountsDb(userRows);
		const repository = createAdminRepository(fixture.db as unknown as Db);

		const result = await repository.listUsers({
			limit: 205,
			cursor: undefined,
			q: undefined,
			includeInactive: false,
			excludeTenantId: undefined
		});

		expect(fixture.countWhereExpressions.length).toBeGreaterThan(1);
		for (const expression of fixture.countWhereExpressions) {
			expect(sqlParams(expression).length).toBeLessThanOrEqual(100);
		}
		expect(result.items).toHaveLength(205);
		expect(result.items[0]?.workspaceCount).toBe(1);
		expect(result.items[204]?.workspaceCount).toBe(1);
	});
});

function createListDb() {
	const queries: Array<ReturnType<typeof createSelectQuery>> = [];
	const db = {
		queries,
		select: vi.fn(() => {
			const query = createSelectQuery();
			queries.push(query);
			return query;
		})
	};
	return db;
}

function createSelectQuery() {
	const query = {
		from: vi.fn(() => query),
		where: vi.fn(() => query),
		orderBy: vi.fn(() => query),
		limit: vi.fn(() => query),
		offset: vi.fn(async () => [])
	};
	return query;
}

function createUserListWithCountsDb(userRows: Array<ReturnType<typeof userRow>>) {
	const countWhereExpressions: unknown[] = [];
	const db = {
		select: vi.fn((selection?: unknown) => {
			if (selection === undefined) {
				const userQuery = {
					from: vi.fn(() => userQuery),
					where: vi.fn(() => userQuery),
					orderBy: vi.fn(() => userQuery),
					limit: vi.fn(() => userQuery),
					offset: vi.fn(async () => userRows)
				};
				return userQuery;
			}

			let countWhere: unknown;
			const countQuery = {
				from: vi.fn(() => countQuery),
				where: vi.fn((expression: unknown) => {
					countWhere = expression;
					countWhereExpressions.push(expression);
					return countQuery;
				}),
				groupBy: vi.fn(async () =>
					sqlParams(countWhere).map((userId) => ({ userId, count: 1 }))
				)
			};
			return countQuery;
		})
	};

	return { db, countWhereExpressions };
}

function userRow(index: number) {
	const timestamp = new Date('2026-01-01T00:00:00.000Z');
	return {
		id: `usr_${index}`,
		username: `user${index}`,
		passwordHash: 'hash',
		isAdmin: false,
		isActive: true,
		lastActiveTenantId: null,
		createdAt: timestamp,
		updatedAt: timestamp,
		deletedAt: null
	};
}
