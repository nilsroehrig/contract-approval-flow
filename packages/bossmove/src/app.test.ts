import { mkdtemp, rm, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { asFunction } from 'awilix';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { closeDatabaseClient, createDatabaseClient, migrateDatabase } from 'database';
import { seedDemoData } from 'database/seeds';
import { contractDrafts, contracts } from 'database/schema';
import { createBossMoveApp } from './app';
import { createBossMoveCompositionRoot } from './composition-root';

describe('BossMove API', () => {
	it('serves a demo dashboard for exercising every BossMove path', async () => {
		const client = createDatabaseClient({ url: ':memory:' });
		migrateDatabase(client);
		seedDemoData(client);

		try {
			const app = createBossMoveApp(
				createBossMoveCompositionRoot({
					databaseClient: client,
					outboxDirectory: join(tmpdir(), 'bossmove-unused'),
					deliveryRecipient: 'customer-demo@example.test'
				})
			);

			const response = await request(app).get('/').expect(200).expect('Content-Type', /html/);

			expect(response.text).toContain('BossMove Supervisor Console');
			expect(response.text).toContain('Pending approvals');
			expect(response.text).toContain('/contract-drafts/pending-approval');
			expect(response.text).toContain('data-action="refresh-pending"');
			expect(response.text).toContain('data-action="approve-custom"');
			expect(response.text).toContain('id="custom-draft-id"');
			expect(response.text).toContain('/demo/reset');
			expect(response.text).toContain('/demo/state');
			expect(response.text).toContain('/contract-drafts/');
			expect(response.text).toContain('/contracts/');
			expect(response.text).toContain('Successful approval');
			expect(response.text).toContain('Unauthorized approval');
			expect(response.text).toContain('Missing user');
			expect(response.text).toContain('Missing draft');
			expect(response.text).toContain('Invalid draft state');
			expect(response.text).toContain('Successful delivery');
			expect(response.text).toContain('Missing contract delivery');
			expect(response.text).toContain('<details class="card success"');
			expect(response.text).toContain('<summary>');
			expect(response.text).toContain('data-result-for="approve-success"');
			expect(response.text).toContain('data-result-for="approve-unauthorized"');
			expect(response.text).toContain('data-result-for="approve-missing-user"');
			expect(response.text).toContain('data-result-for="approve-missing-draft"');
			expect(response.text).toContain('data-result-for="approve-conflict"');
			expect(response.text).toContain('data-result-for="deliver-success"');
			expect(response.text).toContain('data-result-for="deliver-missing"');
			expect(response.text).toContain('role="alert"');
			expect(response.text).toContain('id="notice"');
			expect(response.text).toContain('writeResult(action, entry)');
			expect(response.text).not.toContain('document.querySelectorAll(\'[data-result-for]\')');
		} finally {
			closeDatabaseClient(client);
		}
	});

	it('lists submitted contract drafts pending approval', async () => {
		const client = createDatabaseClient({ url: ':memory:' });
		migrateDatabase(client);
		seedDemoData(client);

		try {
			client.db
				.insert(contractDrafts)
				.values([
					{
						id: 'pending-draft',
						authorId: 'maya-seller',
						customerId: 'customer-1',
						details: { title: 'Pending Enterprise Agreement' },
						status: 'submitted'
					},
					{
						id: 'draft-not-pending',
						authorId: 'maya-seller',
						customerId: 'customer-1',
						details: { title: 'Still a draft' },
						status: 'draft'
					},
					{
						id: 'signed-not-pending',
						authorId: 'maya-seller',
						customerId: 'customer-1',
						details: { title: 'Already approved' },
						status: 'signed-off'
					}
				])
				.run();

			const app = createBossMoveApp(
				createBossMoveCompositionRoot({
					databaseClient: client,
					outboxDirectory: join(tmpdir(), 'bossmove-unused'),
					deliveryRecipient: 'customer-demo@example.test'
				})
			);

			await request(app)
				.get('/contract-drafts/pending-approval')
				.expect(200, {
					drafts: [
						{
							id: 'pending-draft',
							authorId: 'maya-seller',
							customerId: 'customer-1',
							details: { title: 'Pending Enterprise Agreement' },
							status: 'submitted'
						}
					]
				});
		} finally {
			closeDatabaseClient(client);
		}
	});

	it('resets deterministic demo data for the dashboard', async () => {
		const client = createDatabaseClient({ url: ':memory:' });
		migrateDatabase(client);
		seedDemoData(client);

		try {
			const app = createBossMoveApp(
				createBossMoveCompositionRoot({
					databaseClient: client,
					outboxDirectory: join(tmpdir(), 'bossmove-unused'),
					deliveryRecipient: 'customer-demo@example.test'
				})
			);

			await request(app).post('/demo/reset').expect(200, {
				drafts: {
					submitted: 'bossmove-demo-submitted',
					conflict: 'bossmove-demo-conflict',
					missing: 'bossmove-demo-missing'
				},
				contracts: []
			});

			expect(client.db.select().from(contractDrafts).all()).toEqual([
				expect.objectContaining({ id: 'bossmove-demo-conflict', status: 'draft' }),
				expect.objectContaining({ id: 'bossmove-demo-submitted', status: 'submitted' })
			]);
		} finally {
			closeDatabaseClient(client);
		}
	});

	it('approves submitted contract drafts', async () => {
		const client = createDatabaseClient({ url: ':memory:' });
		migrateDatabase(client);
		seedDemoData(client);

		try {
			client.db
				.insert(contractDrafts)
				.values({
					id: 'submitted-draft',
					authorId: 'maya-seller',
					customerId: 'customer-1',
					details: { title: 'Enterprise Platform Agreement' },
					status: 'submitted'
				})
				.run();

			const app = createBossMoveApp(
				createBossMoveCompositionRoot({
					databaseClient: client,
					outboxDirectory: join(tmpdir(), 'bossmove-unused'),
					deliveryRecipient: 'customer-demo@example.test'
				})
			);

			await request(app)
				.post('/contract-drafts/submitted-draft/approval')
				.set('x-bossmove-user-id', 'robin-manager')
				.expect(204);

			expect(client.db.select().from(contractDrafts).all()).toEqual([
				expect.objectContaining({ id: 'submitted-draft', status: 'signed-off' })
			]);
		} finally {
			closeDatabaseClient(client);
		}
	});

	it('resolves route dependencies from the BossMove container', async () => {
		const client = createDatabaseClient({ url: ':memory:' });
		migrateDatabase(client);
		seedDemoData(client);

		try {
			client.db
				.insert(contractDrafts)
				.values({
					id: 'container-resolved-draft',
					authorId: 'maya-seller',
					customerId: 'customer-1',
					details: { title: 'Enterprise Platform Agreement' },
					status: 'submitted'
				})
				.run();

			const container = createBossMoveCompositionRoot({
				databaseClient: client,
				outboxDirectory: join(tmpdir(), 'bossmove-unused'),
				deliveryRecipient: 'customer-demo@example.test'
			});
			const app = createBossMoveApp(container);

			expect(container.resolve('approveContractDraft')).toBeTypeOf('function');

			container.register({
				approveContractDraft: asFunction(
					() => async ({ contractDraftId }: { contractDraftId: string }) => {
						client.db
							.update(contractDrafts)
							.set({ status: 'signed-off' })
							.where(eq(contractDrafts.id, contractDraftId))
							.run();
					}
				)
			});

			await request(app)
				.post('/contract-drafts/container-resolved-draft/approval')
				.set('x-bossmove-user-id', 'robin-manager')
				.expect(204);

			expect(client.db.select().from(contractDrafts).all()).toEqual([
				expect.objectContaining({ id: 'container-resolved-draft', status: 'signed-off' })
			]);
		} finally {
			closeDatabaseClient(client);
		}
	});

	it('writes an email when sending a signed contract', async () => {
		const client = createDatabaseClient({ url: ':memory:' });
		const outboxDirectory = await mkdtemp(join(tmpdir(), 'bossmove-outbox-'));
		migrateDatabase(client);
		seedDemoData(client);

		try {
			client.db
				.insert(contractDrafts)
				.values({
					id: 'draft-to-send',
					authorId: 'maya-seller',
					customerId: 'customer-1',
					details: { title: 'Enterprise Platform Agreement' },
					status: 'submitted'
				})
				.run();

			const app = createBossMoveApp(
				createBossMoveCompositionRoot({
					databaseClient: client,
					outboxDirectory,
					deliveryRecipient: 'customer-demo@example.test'
				})
			);

			await request(app)
				.post('/contract-drafts/draft-to-send/approval')
				.set('x-bossmove-user-id', 'robin-manager')
				.expect(204);

			const [contract] = client.db.select().from(contracts).all();
			expect(contract).toBeDefined();

			await request(app)
				.post(`/contracts/${contract!.id}/delivery`)
				.set('x-bossmove-user-id', 'robin-manager')
				.expect(204);

			await expect(readdir(outboxDirectory)).resolves.toHaveLength(1);
		} finally {
			await rm(outboxDirectory, { recursive: true, force: true });
			closeDatabaseClient(client);
		}
	});

	it('rejects requests without a BossMove user header', async () => {
		const client = createDatabaseClient({ url: ':memory:' });
		migrateDatabase(client);
		seedDemoData(client);

		try {
			const app = createBossMoveApp(
				createBossMoveCompositionRoot({
					databaseClient: client,
					outboxDirectory: join(tmpdir(), 'bossmove-unused'),
					deliveryRecipient: 'customer-demo@example.test'
				})
			);

			await request(app).post('/contract-drafts/missing/approval').expect(401, {
				error: 'missing_bossmove_user'
			});
		} finally {
			closeDatabaseClient(client);
		}
	});

	it('maps missing contract drafts to 404', async () => {
		const client = createDatabaseClient({ url: ':memory:' });
		migrateDatabase(client);
		seedDemoData(client);

		try {
			const app = createBossMoveApp(
				createBossMoveCompositionRoot({
					databaseClient: client,
					outboxDirectory: join(tmpdir(), 'bossmove-unused'),
					deliveryRecipient: 'customer-demo@example.test'
				})
			);

			await request(app)
				.post('/contract-drafts/missing/approval')
				.set('x-bossmove-user-id', 'robin-manager')
				.expect(404);
		} finally {
			closeDatabaseClient(client);
		}
	});

	it('maps salesperson approval attempts to 403', async () => {
		const client = createDatabaseClient({ url: ':memory:' });
		migrateDatabase(client);
		seedDemoData(client);

		try {
			const app = createBossMoveApp(
				createBossMoveCompositionRoot({
					databaseClient: client,
					outboxDirectory: join(tmpdir(), 'bossmove-unused'),
					deliveryRecipient: 'customer-demo@example.test'
				})
			);

			await request(app)
				.post('/contract-drafts/missing/approval')
				.set('x-bossmove-user-id', 'maya-seller')
				.expect(403);
		} finally {
			closeDatabaseClient(client);
		}
	});

	it('maps non-submitted draft approval attempts to 409', async () => {
		const client = createDatabaseClient({ url: ':memory:' });
		migrateDatabase(client);
		seedDemoData(client);

		try {
			client.db
				.insert(contractDrafts)
				.values({
					id: 'draft-state-conflict',
					authorId: 'maya-seller',
					customerId: 'customer-1',
					details: { title: 'Enterprise Platform Agreement' },
					status: 'draft'
				})
				.run();

			const app = createBossMoveApp(
				createBossMoveCompositionRoot({
					databaseClient: client,
					outboxDirectory: join(tmpdir(), 'bossmove-unused'),
					deliveryRecipient: 'customer-demo@example.test'
				})
			);

			await request(app)
				.post('/contract-drafts/draft-state-conflict/approval')
				.set('x-bossmove-user-id', 'robin-manager')
				.expect(409);
		} finally {
			closeDatabaseClient(client);
		}
	});
});
