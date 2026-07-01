import { describe, expect, it } from 'vitest';

import { InvalidContractDraftStateError } from '../errors/invalid-contract-draft-state-error';
import { ResourceNotFoundError } from '../errors/resource-not-found-error';
import { UnauthorizedAccessError } from '../errors/unauthorized-access-error';
import { createEditContractDraftUseCase } from './edit-contract-draft';
import {
	changedDetails,
	createContractDraft,
	createContractDraftStore,
	otherSalesperson,
	salesperson
} from './test-support';

describe('editContractDraft', () => {
	it('updates details on an unsubmitted draft', async () => {
		const draft = createContractDraft({ status: 'draft' });
		const contractDrafts = createContractDraftStore([draft]);
		const editContractDraft = createEditContractDraftUseCase({
			contractDrafts
		});

		await editContractDraft({
			author: salesperson,
			contractDraftId: draft.id,
			details: changedDetails
		});

		expect(contractDrafts.updated).toEqual([{ ...draft, details: changedDetails }]);
	});

	it('rejects edits by employees other than the draft author', async () => {
		const draft = createContractDraft({ status: 'draft' });
		const contractDrafts = createContractDraftStore([draft]);
		const editContractDraft = createEditContractDraftUseCase({
			contractDrafts
		});

		await expect(
			editContractDraft({
				author: otherSalesperson,
				contractDraftId: draft.id,
				details: changedDetails
			})
		).rejects.toBeInstanceOf(UnauthorizedAccessError);
		expect(contractDrafts.updated).toEqual([]);
	});

	it('rejects missing contract drafts', async () => {
		const editContractDraft = createEditContractDraftUseCase({
			contractDrafts: createContractDraftStore()
		});

		await expect(
			editContractDraft({
				author: salesperson,
				contractDraftId: 'missing',
				details: changedDetails
			})
		).rejects.toBeInstanceOf(ResourceNotFoundError);
	});

	it('rejects edits once a draft is submitted', async () => {
		const draft = createContractDraft({ status: 'submitted' });
		const editContractDraft = createEditContractDraftUseCase({
			contractDrafts: createContractDraftStore([draft])
		});

		await expect(
			editContractDraft({
				author: salesperson,
				contractDraftId: draft.id,
				details: changedDetails
			})
		).rejects.toBeInstanceOf(InvalidContractDraftStateError);
	});
});
