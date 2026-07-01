import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Customer, Employee } from 'contract-approval-flow/domain';
import { UnauthorizedAccessError } from 'contract-approval-flow/errors';

let requestEvent: {
	locals: App.Locals;
	cookies: {
		set: ReturnType<typeof vi.fn>;
		delete: ReturnType<typeof vi.fn>;
	};
	url: URL;
};

vi.mock('$app/server', () => ({
	getRequestEvent: () => requestEvent,
	query: (handler: () => unknown) => handler,
	form: (schemaOrHandler: unknown, maybeHandler?: unknown) => {
		return maybeHandler ?? schemaOrHandler;
	}
}));

const mayaSeller: Employee = {
	id: 'maya-seller',
	name: 'Maya Schneider',
	role: 'salesperson',
	servedSegment: { id: 'enterprise', name: 'Enterprise' }
};

const acmeCustomer: Customer = {
	id: 'customer-1',
	name: 'Acme GmbH',
	segment: { id: 'enterprise', name: 'Enterprise' }
};

const globexCustomer: Customer = {
	id: 'customer-2',
	name: 'Globex AG',
	segment: { id: 'mid-market', name: 'Mid-market' }
};

function createLocals(overrides: Partial<App.Locals['salesfront']> = {}): App.Locals {
	return {
		salesfront: {
			currentEmployee: mayaSeller,
			ports: {
				deleteContractDraft: vi.fn(),
				draftContract: vi.fn(),
				editContractDraft: vi.fn(),
				viewContractDrafts: vi.fn(),
				submitContractDraftForApproval: vi.fn(),
				reworkContractDraft: vi.fn(),
				withdrawContractDraft: vi.fn()
			},
			support: {
				listLoginOptions: vi.fn(),
				listCustomers: vi.fn(),
				listCustomersForSegment: vi.fn(),
				findCustomer: vi.fn(),
				findLoginUser: vi.fn()
			},
			...overrides
		}
	};
}

beforeEach(() => {
	requestEvent = {
		locals: createLocals(),
		cookies: {
			set: vi.fn(),
			delete: vi.fn()
		},
		url: new URL('http://localhost/')
	};
});

describe('SalesFront remotes', () => {
	it('returns only customers in the current salesperson segment', async () => {
		requestEvent.locals = createLocals({
			support: {
				...requestEvent.locals.salesfront.support,
				listCustomersForSegment: vi.fn().mockResolvedValue([acmeCustomer])
			}
		});
		const { getCustomers } = await import('./salesfront.remote');

		await expect(getCustomers()).resolves.toEqual([acmeCustomer]);
		expect(requestEvent.locals.salesfront.support.listCustomersForSegment).toHaveBeenCalledWith(
			'enterprise'
		);
	});

	it('returns a failed result when draft creation is outside the salesperson segment', async () => {
		const draftContract = vi
			.fn()
			.mockRejectedValue(
				new UnauthorizedAccessError('salesperson_does_not_serve_customer_segment')
			);
		requestEvent.locals = createLocals({
			ports: {
				...requestEvent.locals.salesfront.ports,
				draftContract
			},
			support: {
				...requestEvent.locals.salesfront.support,
				findCustomer: vi.fn().mockResolvedValue(globexCustomer)
			}
		});
		const { createContractDraft } = await import('./salesfront.remote');
		const createContractDraftForm = createContractDraft as unknown as (payload: {
			customerId: string;
			details: string;
		}) => Promise<{ success: boolean; message: string }>;

		await expect(
			createContractDraftForm({
				customerId: 'customer-2',
				details: JSON.stringify({ title: { type: 'title', text: 'Mid-market agreement' } })
			})
		).resolves.toEqual({
			success: false,
			message: 'Choose a customer in your Enterprise segment.'
		});
	});
});
