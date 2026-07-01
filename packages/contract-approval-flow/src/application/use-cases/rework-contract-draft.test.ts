import { describe, expect, it } from 'vitest';

import { InvalidContractDraftStateError } from '../errors/invalid-contract-draft-state-error';
import { ResourceNotFoundError } from '../errors/resource-not-found-error';
import { UnauthorizedAccessError } from '../errors/unauthorized-access-error';
import { createReworkContractDraftUseCase } from './rework-contract-draft';
import {
	changedDetails,
	createContractDraft,
	createContractDraftStore,
	otherSalesperson,
	salesperson
} from './test-support';

describe('reworkContractDraft', () => {
	it('updates details and marks a reviewed draft as reworked', async () => {
		const draft = createContractDraft({ status: 'reviewed' });
		const contractDrafts = createContractDraftStore([draft]);
		const reworkContractDraft = createReworkContractDraftUseCase({ contractDrafts });

		await reworkContractDraft({
			author: salesperson,
			contractDraftId: draft.id,
			details: changedDetails
		});

		expect(contractDrafts.updated).toEqual([
			{ ...draft, details: changedDetails, status: 'reworked' }
		]);
	});

	it('rejects rework by employees other than the draft author', async () => {
		const draft = createContractDraft({ status: 'reviewed' });
		const contractDrafts = createContractDraftStore([draft]);
		const reworkContractDraft = createReworkContractDraftUseCase({ contractDrafts });

		await expect(
			reworkContractDraft({
				author: otherSalesperson,
				contractDraftId: draft.id,
				details: changedDetails
			})
		).rejects.toBeInstanceOf(UnauthorizedAccessError);
		expect(contractDrafts.updated).toEqual([]);
	});

	it('rejects missing contract drafts', async () => {
		const reworkContractDraft = createReworkContractDraftUseCase({
			contractDrafts: createContractDraftStore()
		});

		await expect(
			reworkContractDraft({
				author: salesperson,
				contractDraftId: 'missing',
				details: changedDetails
			})
		).rejects.toBeInstanceOf(ResourceNotFoundError);
	});

	it('rejects rework for drafts that are not reviewed', async () => {
		const draft = createContractDraft({ status: 'submitted' });
		const reworkContractDraft = createReworkContractDraftUseCase({
			contractDrafts: createContractDraftStore([draft])
		});

		await expect(
			reworkContractDraft({
				author: salesperson,
				contractDraftId: draft.id,
				details: changedDetails
			})
		).rejects.toBeInstanceOf(InvalidContractDraftStateError);
	});
});
