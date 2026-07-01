import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { closeDatabaseClient, createDatabaseClient } from './client';
import { migrateDatabase } from './migrate';
import { contracts, customerSegments, customers, employees } from './schema';
import { seedDemoData } from './seeds';

describe('demo seeds', () => {
	it('seeds demo employees and customers idempotently', async () => {
		const directory = await mkdtemp(join(tmpdir(), 'salesfront-db-'));
		const client = createDatabaseClient({ url: join(directory, 'test.sqlite') });

		try {
			migrateDatabase(client);
			seedDemoData(client);
			seedDemoData(client);

			expect(client.db.select().from(customerSegments).all()).toEqual([
				{ id: 'enterprise', name: 'Enterprise' },
				{ id: 'mid-market', name: 'Mid-market' },
				{ id: 'public-sector', name: 'Public sector' }
			]);

			expect(client.db.select().from(employees).all()).toEqual([
				{
					id: 'maya-seller',
					name: 'Maya Schneider',
					role: 'salesperson',
					servedSegmentId: 'enterprise'
				},
				{
					id: 'jonas-seller',
					name: 'Jonas Becker',
					role: 'salesperson',
					servedSegmentId: 'mid-market'
				},
				{
					id: 'robin-manager',
					name: 'Robin Keller',
					role: 'sales supervisor',
					servedSegmentId: null
				}
			]);
			expect(client.db.select().from(customers).all()).toEqual([
				{ id: 'customer-1', name: 'Acme GmbH', segmentId: 'enterprise' },
				{ id: 'customer-2', name: 'Globex AG', segmentId: 'mid-market' },
				{ id: 'customer-3', name: 'Initech GmbH', segmentId: 'public-sector' }
			]);
			expect(client.db.select().from(contracts).all()).toEqual([]);
		} finally {
			closeDatabaseClient(client);
			await rm(directory, { recursive: true, force: true });
		}
	});

	it('backfills demo customer segments and employee assignments when upgrading from 0000', async () => {
		const directory = await mkdtemp(join(tmpdir(), 'salesfront-db-'));
		const client = createDatabaseClient({ url: join(directory, 'test.sqlite') });
		const migrationSql = await readFile(
			new URL('../drizzle/0001_customer_segments.sql', import.meta.url),
			'utf8'
		);

		try {
			client.sqlite.exec(`
				CREATE TABLE contract_drafts (
					id text PRIMARY KEY NOT NULL,
					author_id text NOT NULL,
					customer_id text NOT NULL,
					details text NOT NULL,
					status text NOT NULL,
					FOREIGN KEY (author_id) REFERENCES employees(id) ON DELETE restrict,
					FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE restrict
				);
				CREATE TABLE customers (id text PRIMARY KEY NOT NULL, name text NOT NULL, segment text NOT NULL);
				CREATE TABLE employees (id text PRIMARY KEY NOT NULL, name text NOT NULL, role text NOT NULL);
				INSERT INTO employees (id, name, role) VALUES
					('maya-seller', 'Maya Schneider', 'salesperson'),
					('jonas-seller', 'Jonas Becker', 'salesperson'),
					('robin-manager', 'Robin Keller', 'sales supervisor');
				INSERT INTO customers (id, name, segment) VALUES
					('customer-1', 'Acme GmbH', 'Enterprise'),
					('customer-2', 'Globex AG', 'Mid-market'),
					('customer-3', 'Initech GmbH', 'Public sector');
			`);

			client.sqlite.exec(migrationSql);

			expect(client.db.select().from(customerSegments).all()).toEqual([
				{ id: 'enterprise', name: 'Enterprise' },
				{ id: 'mid-market', name: 'Mid-market' },
				{ id: 'public-sector', name: 'Public sector' }
			]);
			expect(client.db.select().from(employees).all()).toEqual([
				{
					id: 'maya-seller',
					name: 'Maya Schneider',
					role: 'salesperson',
					servedSegmentId: 'enterprise'
				},
				{
					id: 'jonas-seller',
					name: 'Jonas Becker',
					role: 'salesperson',
					servedSegmentId: 'mid-market'
				},
				{
					id: 'robin-manager',
					name: 'Robin Keller',
					role: 'sales supervisor',
					servedSegmentId: null
				}
			]);
			expect(client.db.select().from(customers).all()).toEqual([
				{ id: 'customer-1', name: 'Acme GmbH', segmentId: 'enterprise' },
				{ id: 'customer-2', name: 'Globex AG', segmentId: 'mid-market' },
				{ id: 'customer-3', name: 'Initech GmbH', segmentId: 'public-sector' }
			]);
		} finally {
			closeDatabaseClient(client);
			await rm(directory, { recursive: true, force: true });
		}
	});
});
