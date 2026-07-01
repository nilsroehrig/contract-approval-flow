import { describe, expect, it } from 'vitest';

import { closeDatabaseClient, createDatabaseClient, migrateDatabase } from 'database';
import { seedDemoData } from 'database/seeds';
import { contractDrafts, contracts } from 'database/schema';
import type { ContractDraft, SalesSupervisor } from 'contract-approval-flow/domain';
import { createSqliteContractAdapter } from './sqlite-contracts';

describe('createSqliteContractAdapter', () => {
	it('signs off a contract draft transactionally', async () => {
		const client = createDatabaseClient({ url: ':memory:' });
		migrateDatabase(client);
		seedDemoData(client);

		try {
			const draft: ContractDraft = {
				id: 'draft-for-signoff',
				author: {
					id: 'maya-seller',
					name: 'Maya Schneider',
					role: 'salesperson',
					servedSegment: { id: 'enterprise', name: 'Enterprise' }
				},
				customer: {
					id: 'customer-1',
					name: 'Acme GmbH',
					segment: { id: 'enterprise', name: 'Enterprise' }
				},
				details: { title: 'Enterprise Platform Agreement' },
				status: 'submitted'
			};
			const approver: SalesSupervisor = {
				id: 'robin-manager',
				name: 'Robin Keller',
				role: 'sales supervisor'
			};

			client.db
				.insert(contractDrafts)
				.values({
					id: draft.id,
					authorId: draft.author.id,
					customerId: draft.customer.id,
					details: draft.details,
					status: draft.status
				})
				.run();

			const adapter = createSqliteContractAdapter({ db: client.db });

			await adapter.signOffContractDraft({
				contractDraft: { ...draft, status: 'signed-off' },
				contract: {
					author: draft.author,
					approver,
					customer: draft.customer,
					details: draft.details
				}
			});

			expect(client.db.select().from(contractDrafts).all()).toEqual([
				expect.objectContaining({ id: 'draft-for-signoff', status: 'signed-off' })
			]);
			expect(client.db.select().from(contracts).all()).toEqual([
				expect.objectContaining({
					authorId: 'maya-seller',
					approverId: 'robin-manager',
					customerId: 'customer-1',
					details: { title: 'Enterprise Platform Agreement' }
				})
			]);
		} finally {
			closeDatabaseClient(client);
		}
	});
});
