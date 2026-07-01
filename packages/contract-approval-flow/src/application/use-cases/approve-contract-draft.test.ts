import { describe, expect, it } from 'vitest';

import { InvalidContractDraftStateError } from '../errors/invalid-contract-draft-state-error';
import { ResourceNotFoundError } from '../errors/resource-not-found-error';
import { UnauthorizedAccessError } from '../errors/unauthorized-access-error';
import { createApproveContractDraftUseCase } from './approve-contract-draft';
import {
	createContractDraft,
	createContractDraftStore,
	createContractStore,
	customer,
	details,
	salesperson,
	supervisor
} from './test-support';

describe('approveContractDraft', () => {
	it('delegates sign-off and contract creation as one outgoing operation', async () => {
		const draft = createContractDraft({ status: 'submitted' });
		const contractDrafts = createContractDraftStore([draft]);
		const contracts = createContractStore();
		const approveContractDraft = createApproveContractDraftUseCase({ contractDrafts, contracts });

		await approveContractDraft({ approver: supervisor, contractDraftId: draft.id });

		expect(contractDrafts.updated).toEqual([]);
		expect(contracts.signedOffDrafts).toEqual([
			{
				contractDraft: { ...draft, status: 'signed-off' },
				contract: {
					approver: supervisor,
					author: salesperson,
					customer,
					details
				}
			}
		]);
	});

	it('rejects approval by salespeople', async () => {
		const draft = createContractDraft({ status: 'submitted' });
		const contracts = createContractStore();
		const approveContractDraft = createApproveContractDraftUseCase({
			contractDrafts: createContractDraftStore([draft]),
			contracts
		});

		await expect(
			approveContractDraft({ approver: salesperson, contractDraftId: draft.id })
		).rejects.toBeInstanceOf(UnauthorizedAccessError);
		expect(contracts.signedOffDrafts).toEqual([]);
	});

	it('rejects missing contract drafts', async () => {
		const approveContractDraft = createApproveContractDraftUseCase({
			contractDrafts: createContractDraftStore(),
			contracts: createContractStore()
		});

		await expect(
			approveContractDraft({ approver: supervisor, contractDraftId: 'missing' })
		).rejects.toBeInstanceOf(ResourceNotFoundError);
	});

	it.each(['draft', 'reviewed', 'reworked', 'signed-off'] as const)(
		'rejects %s drafts',
		async (status) => {
			const draft = createContractDraft({ status });
			const contracts = createContractStore();
			const approveContractDraft = createApproveContractDraftUseCase({
				contractDrafts: createContractDraftStore([draft]),
				contracts
			});

			await expect(
				approveContractDraft({ approver: supervisor, contractDraftId: draft.id })
			).rejects.toBeInstanceOf(InvalidContractDraftStateError);

			expect(contracts.signedOffDrafts).toEqual([]);
		}
	);
});
