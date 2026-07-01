import { describe, expect, it } from 'vitest';

import { UnauthorizedAccessError } from '../errors/unauthorized-access-error';
import { createDraftContractUseCase } from './draft-contract';
import {
	createContractDraftStore,
	customer,
	details,
	salesperson,
	supervisor
} from './test-support';

describe('draftContract', () => {
	it('creates a draft contract for a salesperson', async () => {
		const contractDrafts = createContractDraftStore();
		const draftContract = createDraftContractUseCase({ contractDrafts });

		await draftContract({ author: salesperson, customer, details });

		expect(contractDrafts.created).toEqual([
			{
				author: salesperson,
				customer,
				details,
				status: 'draft'
			}
		]);
	});

	it('rejects contract drafts created by supervisors', async () => {
		const contractDrafts = createContractDraftStore();
		const draftContract = createDraftContractUseCase({ contractDrafts });

		await expect(draftContract({ author: supervisor, customer, details })).rejects.toBeInstanceOf(
			UnauthorizedAccessError
		);
		expect(contractDrafts.created).toEqual([]);
	});

	it('rejects contract drafts for customers outside the salesperson served segment', async () => {
		const contractDrafts = createContractDraftStore();
		const draftContract = createDraftContractUseCase({ contractDrafts });

		await expect(
			draftContract({
				author: salesperson,
				customer: {
					id: 'customer-2',
					name: 'Customer Two',
					segment: { id: 'mid-market', name: 'Mid-market' }
				},
				details
			})
		).rejects.toBeInstanceOf(UnauthorizedAccessError);

		expect(contractDrafts.created).toEqual([]);
	});
});
