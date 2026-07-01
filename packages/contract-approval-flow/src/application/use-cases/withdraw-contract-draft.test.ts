import { describe, expect, it } from 'vitest';

import { InvalidContractDraftStateError } from '../errors/invalid-contract-draft-state-error';
import { ResourceNotFoundError } from '../errors/resource-not-found-error';
import { UnauthorizedAccessError } from '../errors/unauthorized-access-error';
import { createWithdrawContractDraftUseCase } from './withdraw-contract-draft';
import {
	createContractDraft,
	createContractDraftStore,
	otherSalesperson,
	salesperson
} from './test-support';

describe('withdrawContractDraft', () => {
	it('moves a salesperson-owned submitted draft back to draft', async () => {
		const draft = createContractDraft({ status: 'submitted' });
		const contractDrafts = createContractDraftStore([draft]);
		const withdrawContractDraft = createWithdrawContractDraftUseCase({ contractDrafts });

		await withdrawContractDraft({ author: salesperson, contractDraftId: draft.id });

		expect(contractDrafts.updated).toEqual([{ ...draft, status: 'draft' }]);
	});

	it('rejects withdraws by employees other than the draft author', async () => {
		const draft = createContractDraft({ status: 'submitted' });
		const contractDrafts = createContractDraftStore([draft]);
		const withdrawContractDraft = createWithdrawContractDraftUseCase({ contractDrafts });

		await expect(
			withdrawContractDraft({ author: otherSalesperson, contractDraftId: draft.id })
		).rejects.toBeInstanceOf(UnauthorizedAccessError);
		expect(contractDrafts.updated).toEqual([]);
	});

	it('rejects missing contract drafts', async () => {
		const withdrawContractDraft = createWithdrawContractDraftUseCase({
			contractDrafts: createContractDraftStore()
		});

		await expect(
			withdrawContractDraft({ author: salesperson, contractDraftId: 'missing' })
		).rejects.toBeInstanceOf(ResourceNotFoundError);
	});

	it('rejects withdraws after supervisor review', async () => {
		const draft = createContractDraft({ status: 'reviewed' });
		const withdrawContractDraft = createWithdrawContractDraftUseCase({
			contractDrafts: createContractDraftStore([draft])
		});

		await expect(
			withdrawContractDraft({ author: salesperson, contractDraftId: draft.id })
		).rejects.toBeInstanceOf(InvalidContractDraftStateError);
	});
});
