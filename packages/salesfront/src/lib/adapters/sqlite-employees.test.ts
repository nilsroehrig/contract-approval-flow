import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { closeDatabaseClient, createDatabaseClient, type DatabaseClient } from 'database/client';
import { migrateDatabase } from 'database/migrate';
import { demoEmployees, seedDemoData } from 'database/seeds';
import { createSqliteEmployeeAdapter } from './sqlite-employees';

let client: DatabaseClient;

beforeEach(() => {
	client = createDatabaseClient({ url: ':memory:' });
	migrateDatabase(client);
	seedDemoData(client);
});

afterEach(() => {
	closeDatabaseClient(client);
});

describe('createSqliteEmployeeAdapter', () => {
	it('lists seeded demo employees and finds them by ID', async () => {
		const employees = createSqliteEmployeeAdapter({ db: client.db });

		await expect(employees.list()).resolves.toEqual([
			{
				id: 'maya-seller',
				name: 'Maya Schneider',
				role: 'salesperson',
				servedSegment: { id: 'enterprise', name: 'Enterprise' }
			},
			{
				id: 'jonas-seller',
				name: 'Jonas Becker',
				role: 'salesperson',
				servedSegment: { id: 'mid-market', name: 'Mid-market' }
			},
			{
				id: 'robin-manager',
				name: 'Robin Keller',
				role: 'sales supervisor'
			}
		]);
		await expect(employees.findById(demoEmployees[0].id)).resolves.toEqual({
			id: 'maya-seller',
			name: 'Maya Schneider',
			role: 'salesperson',
			servedSegment: { id: 'enterprise', name: 'Enterprise' }
		});
	});

	it('maps database rows to employee domain objects', async () => {
		const employees = createSqliteEmployeeAdapter({ db: client.db });

		await expect(employees.findById('maya-seller')).resolves.toEqual({
			id: 'maya-seller',
			name: 'Maya Schneider',
			role: 'salesperson',
			servedSegment: { id: 'enterprise', name: 'Enterprise' }
		});

		await expect(employees.findById('robin-manager')).resolves.toEqual({
			id: 'robin-manager',
			name: 'Robin Keller',
			role: 'sales supervisor'
		});
	});
});
