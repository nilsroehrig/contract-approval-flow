import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { closeDatabaseClient, createDatabaseClient, type DatabaseClient } from 'database/client';
import { migrateDatabase } from 'database/migrate';
import { contractDrafts } from 'database/schema';
import { demoCustomers, demoEmployees, seedDemoData } from 'database/seeds';
import { createSqliteContractDraftAdapter } from './sqlite-contract-drafts';

let client: DatabaseClient;

const mayaSeller = {
	id: 'maya-seller',
	name: 'Maya Schneider',
	role: 'salesperson' as const,
	servedSegment: { id: 'enterprise', name: 'Enterprise' }
};
const jonasSeller = {
	id: 'jonas-seller',
	name: 'Jonas Becker',
	role: 'salesperson' as const,
	servedSegment: { id: 'mid-market', name: 'Mid-market' }
};
const acmeCustomer = {
	id: 'customer-1',
	name: 'Acme GmbH',
	segment: { id: 'enterprise', name: 'Enterprise' }
};
const globexCustomer = {
	id: 'customer-2',
	name: 'Globex AG',
	segment: { id: 'mid-market', name: 'Mid-market' }
};

beforeEach(() => {
	client = createDatabaseClient({ url: ':memory:' });
	migrateDatabase(client);
	seedDemoData(client);
});

afterEach(() => {
	closeDatabaseClient(client);
});

describe('createSqliteContractDraftAdapter', () => {
	it('creates, finds, updates, and lists contract drafts by author', async () => {
		const adapter = createSqliteContractDraftAdapter({ db: client.db });

		await adapter.create({
			author: mayaSeller,
			customer: acmeCustomer,
			details: { title: 'Framework agreement' },
			status: 'draft'
		});

		const persistedDraft = client.db.select().from(contractDrafts).get();

		expect(persistedDraft).toMatchObject({
			authorId: demoEmployees[0].id,
			customerId: demoCustomers[0].id,
			details: { title: 'Framework agreement' },
			status: 'draft'
		});
		expect(persistedDraft).not.toHaveProperty('author');
		expect(persistedDraft).not.toHaveProperty('customer');

		await adapter.create({
			author: jonasSeller,
			customer: globexCustomer,
			details: { title: 'Maintenance agreement' },
			status: 'draft'
		});

		const alexDrafts = await adapter.listByAuthor(demoEmployees[0].id);
		expect(alexDrafts).toHaveLength(1);
		expect(alexDrafts[0]).toMatchObject({
			author: mayaSeller,
			customer: acmeCustomer,
			details: { title: 'Framework agreement' }
		});

		const draft = await adapter.findById(alexDrafts[0].id);
		expect(draft).toMatchObject({
			author: mayaSeller,
			customer: acmeCustomer,
			status: 'draft'
		});

		await adapter.update({ ...alexDrafts[0], status: 'submitted' });

		await expect(adapter.findById(alexDrafts[0].id)).resolves.toMatchObject({
			id: alexDrafts[0].id,
			status: 'submitted'
		});

		await adapter.delete(alexDrafts[0].id);

		await expect(adapter.findById(alexDrafts[0].id)).resolves.toBeUndefined();
	});

	it('throws when a contract draft references a missing author', async () => {
		const adapter = createSqliteContractDraftAdapter({ db: client.db });

		client.sqlite.pragma('foreign_keys = OFF');
		client.db
			.insert(contractDrafts)
			.values({
				id: 'bad-draft',
				authorId: 'missing-author',
				customerId: demoCustomers[0].id,
				details: { title: 'Broken draft' },
				status: 'draft'
			})
			.run();
		client.sqlite.pragma('foreign_keys = ON');

		await expect(adapter.findById('bad-draft')).rejects.toThrow(
			'Contract draft bad-draft references missing author missing-author'
		);
	});
});
