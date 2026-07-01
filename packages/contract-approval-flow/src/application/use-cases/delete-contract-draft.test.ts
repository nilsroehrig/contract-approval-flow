import { describe, expect, it } from 'vitest';

import { InvalidContractDraftStateError } from '../errors/invalid-contract-draft-state-error';
import { ResourceNotFoundError } from '../errors/resource-not-found-error';
import { UnauthorizedAccessError } from '../errors/unauthorized-access-error';
import { createDeleteContractDraftUseCase } from './delete-contract-draft';
import {
	createContractDraft,
	createContractDraftStore,
	otherSalesperson,
	salesperson
} from './test-support';

describe('deleteContractDraft', () => {
	it('deletes a salesperson-owned draft that has not been submitted', async () => {
		const draft = createContractDraft({ status: 'draft' });
		const contractDrafts = createContractDraftStore([draft]);
		const deleteContractDraft = createDeleteContractDraftUseCase({ contractDrafts });

		await deleteContractDraft({ author: salesperson, contractDraftId: draft.id });

		expect(contractDrafts.deleted).toEqual([draft.id]);
	});

	it('deletes a salesperson-owned reworked draft before resubmission', async () => {
		const draft = createContractDraft({ status: 'reworked' });
		const contractDrafts = createContractDraftStore([draft]);
		const deleteContractDraft = createDeleteContractDraftUseCase({ contractDrafts });

		await deleteContractDraft({ author: salesperson, contractDraftId: draft.id });

		expect(contractDrafts.deleted).toEqual([draft.id]);
	});

	it('rejects deletes by employees other than the draft author', async () => {
		const draft = createContractDraft({ status: 'draft' });
		const contractDrafts = createContractDraftStore([draft]);
		const deleteContractDraft = createDeleteContractDraftUseCase({ contractDrafts });

		await expect(
			deleteContractDraft({ author: otherSalesperson, contractDraftId: draft.id })
		).rejects.toBeInstanceOf(UnauthorizedAccessError);
		expect(contractDrafts.deleted).toEqual([]);
	});

	it('rejects missing contract drafts', async () => {
		const deleteContractDraft = createDeleteContractDraftUseCase({
			contractDrafts: createContractDraftStore()
		});

		await expect(
			deleteContractDraft({ author: salesperson, contractDraftId: 'missing' })
		).rejects.toBeInstanceOf(ResourceNotFoundError);
	});

	it('rejects deletes once a draft is submitted', async () => {
		const draft = createContractDraft({ status: 'submitted' });
		const deleteContractDraft = createDeleteContractDraftUseCase({
			contractDrafts: createContractDraftStore([draft])
		});

		await expect(
			deleteContractDraft({ author: salesperson, contractDraftId: draft.id })
		).rejects.toBeInstanceOf(InvalidContractDraftStateError);
	});
});
