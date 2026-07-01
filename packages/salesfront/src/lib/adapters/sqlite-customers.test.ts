import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { closeDatabaseClient, createDatabaseClient, type DatabaseClient } from 'database/client';
import { migrateDatabase } from 'database/migrate';
import { demoCustomers, seedDemoData } from 'database/seeds';
import { createSqliteCustomerAdapter } from './sqlite-customers';

let client: DatabaseClient;

const domainCustomers = [
	{ id: 'customer-1', name: 'Acme GmbH', segment: { id: 'enterprise', name: 'Enterprise' } },
	{ id: 'customer-2', name: 'Globex AG', segment: { id: 'mid-market', name: 'Mid-market' } },
	{
		id: 'customer-3',
		name: 'Initech GmbH',
		segment: { id: 'public-sector', name: 'Public sector' }
	}
];

beforeEach(() => {
	client = createDatabaseClient({ url: ':memory:' });
	migrateDatabase(client);
	seedDemoData(client);
});

afterEach(() => {
	closeDatabaseClient(client);
});

describe('createSqliteCustomerAdapter', () => {
	it('lists seeded demo customers and finds them by ID', async () => {
		const customers = createSqliteCustomerAdapter({ db: client.db });

		await expect(customers.list()).resolves.toEqual(domainCustomers);
		await expect(customers.findById(demoCustomers[0].id)).resolves.toEqual(domainCustomers[0]);
	});

	it('lists customers by segment', async () => {
		const customers = createSqliteCustomerAdapter({ db: client.db });

		await expect(customers.listBySegment('enterprise')).resolves.toEqual([domainCustomers[0]]);
	});

	it('maps database rows to customer domain objects', async () => {
		const customers = createSqliteCustomerAdapter({ db: client.db });

		await expect(customers.findById('customer-1')).resolves.toEqual({
			id: 'customer-1',
			name: 'Acme GmbH',
			segment: { id: 'enterprise', name: 'Enterprise' }
		});
	});
});
