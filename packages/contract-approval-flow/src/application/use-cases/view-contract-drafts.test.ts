import { describe, expect, it, vi } from 'vitest';
import type { ContractDraft, Employee } from '../../domain';
import { UnauthorizedAccessError } from '../errors/unauthorized-access-error';
import { createViewContractDraftsUseCase } from './view-contract-drafts';

const alex: Employee = {
	id: 'alex-seller',
	name: 'Alex Seller',
	role: 'salesperson',
	servedSegment: { id: 'enterprise', name: 'Enterprise' }
};
const draft: ContractDraft = {
	id: 'draft-1',
	author: alex,
	customer: {
		id: 'customer-1',
		name: 'Acme GmbH',
		segment: { id: 'enterprise', name: 'Enterprise' }
	},
	details: { title: 'Framework agreement' },
	status: 'draft'
};

describe('createViewContractDraftsUseCase', () => {
	it('lists contract drafts for the requesting salesperson', async () => {
		const contractDrafts = {
			create: vi.fn(),
			findById: vi.fn(),
			update: vi.fn(),
			delete: vi.fn(),
			listByAuthor: vi.fn(async () => [draft])
		};
		const viewContractDrafts = createViewContractDraftsUseCase({ contractDrafts });

		await expect(viewContractDrafts({ requester: alex })).resolves.toEqual([draft]);
		expect(contractDrafts.listByAuthor).toHaveBeenCalledWith('alex-seller');
	});

	it('rejects non-salespeople', async () => {
		const contractDrafts = {
			create: vi.fn(),
			findById: vi.fn(),
			update: vi.fn(),
			delete: vi.fn(),
			listByAuthor: vi.fn()
		};
		const viewContractDrafts = createViewContractDraftsUseCase({ contractDrafts });

		await expect(
			viewContractDrafts({
				requester: { id: 'morgan-manager', name: 'Morgan Manager', role: 'sales supervisor' }
			})
		).rejects.toEqual(new UnauthorizedAccessError('only_salespeople_can_view_contract_drafts'));
	});
});
