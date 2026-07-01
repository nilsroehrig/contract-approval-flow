import { demoCustomers } from 'database/seeds';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSalesfrontRequestContext, seedSalesfrontDemoData } from './composition-root';

const domainCustomers = [
	{ id: 'customer-1', name: 'Acme GmbH', segment: { id: 'enterprise', name: 'Enterprise' } },
	{ id: 'customer-2', name: 'Globex AG', segment: { id: 'mid-market', name: 'Mid-market' } },
	{
		id: 'customer-3',
		name: 'Initech GmbH',
		segment: { id: 'public-sector', name: 'Public sector' }
	}
];

vi.hoisted(() => {
	process.env.SALESFRONT_DATABASE_URL = ':memory:';
});

beforeEach(async () => {
	await seedSalesfrontDemoData();
	await deleteDemoDrafts();
});

afterEach(async () => {
	await deleteDemoDrafts();
});

async function deleteDemoDrafts() {
	const context = await createSalesfrontRequestContext({ get: () => undefined });
	const loginOptions = await context.support.listLoginOptions();

	for (const employee of loginOptions.filter((employee) => employee.role === 'salesperson')) {
		const drafts = await context.ports.viewContractDrafts({ requester: employee });

		for (const draft of drafts) {
			if (draft.status === 'submitted') {
				await context.ports.withdrawContractDraft({ author: employee, contractDraftId: draft.id });
			}

			await context.ports.deleteContractDraft({ author: employee, contractDraftId: draft.id });
		}
	}
}

describe('createSalesfrontRequestContext', () => {
	it('resolves the current salesperson from the demo login cookie', async () => {
		const cookies = {
			get: vi.fn((name: string) => (name === 'salesfront_user' ? 'maya-seller' : undefined))
		};

		const context = await createSalesfrontRequestContext(cookies);

		expect(context.currentEmployee).toMatchObject({
			id: 'maya-seller',
			name: 'Maya Schneider',
			role: 'salesperson',
			servedSegment: { id: 'enterprise', name: 'Enterprise' }
		});
		expect(context.ports.draftContract).toEqual(expect.any(Function));
		expect(context.ports.editContractDraft).toEqual(expect.any(Function));
		expect(context.ports.submitContractDraftForApproval).toEqual(expect.any(Function));
		expect(context.ports.reworkContractDraft).toEqual(expect.any(Function));
	});

	it('ignores missing and supervisor cookies', async () => {
		const missingContext = await createSalesfrontRequestContext({ get: () => undefined });
		const supervisorContext = await createSalesfrontRequestContext({
			get: () => 'robin-manager'
		});

		expect(missingContext.currentEmployee).toBeUndefined();
		expect(supervisorContext.currentEmployee).toBeUndefined();
	});

	it('exposes seeded demo login users from SQLite', async () => {
		const context = await createSalesfrontRequestContext({ get: () => undefined });

		await expect(context.support.listLoginOptions()).resolves.toEqual(
			expect.arrayContaining([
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
				{ id: 'robin-manager', name: 'Robin Keller', role: 'sales supervisor' }
			])
		);
		expect('stores' in context).toBe(false);
	});

	it('exposes seeded demo customers from SQLite', async () => {
		const context = await createSalesfrontRequestContext({ get: () => undefined });

		await expect(context.support.listCustomers()).resolves.toEqual(
			expect.arrayContaining(domainCustomers)
		);
		await expect(context.support.findCustomer(demoCustomers[0].id)).resolves.toEqual(
			domainCustomers[0]
		);
	});

	it('runs the salesperson draft demo flow through the composed ports', async () => {
		const mayaContext = await createSalesfrontRequestContext({ get: () => 'maya-seller' });
		const jonasContext = await createSalesfrontRequestContext({ get: () => 'jonas-seller' });
		const maya = mayaContext.currentEmployee;
		const jonas = jonasContext.currentEmployee;

		expect(maya).toMatchObject({ id: 'maya-seller', role: 'salesperson' });
		expect(jonas).toMatchObject({ id: 'jonas-seller', role: 'salesperson' });

		if (!maya || !jonas) {
			throw new Error('Expected salesperson demo users to resolve from cookies.');
		}

		const customer = await mayaContext.support.findCustomer(demoCustomers[0].id);

		if (!customer) {
			throw new Error('Expected demo customer to resolve from support services.');
		}

		await mayaContext.ports.draftContract({
			author: maya,
			customer,
			details: { title: 'Framework agreement 2026' }
		});

		const mayaDrafts = await mayaContext.ports.viewContractDrafts({ requester: maya });
		expect(mayaDrafts).toHaveLength(1);
		expect(mayaDrafts[0]).toMatchObject({
			author: expect.objectContaining({ id: 'maya-seller' }),
			customer,
			details: { title: 'Framework agreement 2026' },
			status: 'draft'
		});

		await mayaContext.ports.submitContractDraftForApproval({
			author: maya,
			contractDraftId: mayaDrafts[0].id
		});

		await expect(mayaContext.ports.viewContractDrafts({ requester: maya })).resolves.toEqual([
			expect.objectContaining({
				id: mayaDrafts[0].id,
				status: 'submitted'
			})
		]);
		await expect(jonasContext.ports.viewContractDrafts({ requester: jonas })).resolves.toEqual([]);
	});

	it('preserves contract drafts when seeding demo data', async () => {
		const context = await createSalesfrontRequestContext({ get: () => 'maya-seller' });
		const maya = context.currentEmployee;
		const customer = await context.support.findCustomer(demoCustomers[0].id);

		if (!maya || !customer) {
			throw new Error('Expected seeded salesperson and customer to resolve.');
		}

		await context.ports.draftContract({
			author: maya,
			customer,
			details: { title: 'Persistent draft' }
		});

		await seedSalesfrontDemoData();

		await expect(context.ports.viewContractDrafts({ requester: maya })).resolves.toEqual([
			expect.objectContaining({ details: { title: 'Persistent draft' }, status: 'draft' })
		]);
	});
});
