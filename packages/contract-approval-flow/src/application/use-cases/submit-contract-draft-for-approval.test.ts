import { describe, expect, it } from 'vitest';

import { InvalidContractDraftStateError } from '../errors/invalid-contract-draft-state-error';
import { ResourceNotFoundError } from '../errors/resource-not-found-error';
import { UnauthorizedAccessError } from '../errors/unauthorized-access-error';
import { createSubmitContractDraftForApprovalUseCase } from './submit-contract-draft-for-approval';
import {
	createContractDraft,
	createContractDraftStore,
	otherSalesperson,
	salesperson
} from './test-support';

describe('submitContractDraftForApproval', () => {
	it('submits a draft contract for approval', async () => {
		const draft = createContractDraft({ status: 'draft' });
		const contractDrafts = createContractDraftStore([draft]);
		const submitContractDraft = createSubmitContractDraftForApprovalUseCase({ contractDrafts });

		await submitContractDraft({ author: salesperson, contractDraftId: draft.id });

		expect(contractDrafts.updated).toEqual([{ ...draft, status: 'submitted' }]);
	});

	it('submits a reworked contract draft for approval', async () => {
		const draft = createContractDraft({ status: 'reworked' });
		const contractDrafts = createContractDraftStore([draft]);
		const submitContractDraft = createSubmitContractDraftForApprovalUseCase({ contractDrafts });

		await submitContractDraft({ author: salesperson, contractDraftId: draft.id });

		expect(contractDrafts.updated).toEqual([{ ...draft, status: 'submitted' }]);
	});

	it('rejects submissions by employees other than the draft author', async () => {
		const draft = createContractDraft({ status: 'draft' });
		const contractDrafts = createContractDraftStore([draft]);
		const submitContractDraft = createSubmitContractDraftForApprovalUseCase({ contractDrafts });

		await expect(
			submitContractDraft({ author: otherSalesperson, contractDraftId: draft.id })
		).rejects.toBeInstanceOf(UnauthorizedAccessError);
		expect(contractDrafts.updated).toEqual([]);
	});

	it('rejects missing contract drafts', async () => {
		const submitContractDraft = createSubmitContractDraftForApprovalUseCase({
			contractDrafts: createContractDraftStore()
		});

		await expect(
			submitContractDraft({ author: salesperson, contractDraftId: 'missing' })
		).rejects.toBeInstanceOf(ResourceNotFoundError);
	});

	it('rejects reviewed contract drafts', async () => {
		const draft = createContractDraft({ status: 'reviewed' });
		const submitContractDraft = createSubmitContractDraftForApprovalUseCase({
			contractDrafts: createContractDraftStore([draft])
		});

		await expect(
			submitContractDraft({ author: salesperson, contractDraftId: draft.id })
		).rejects.toBeInstanceOf(InvalidContractDraftStateError);
	});
});
