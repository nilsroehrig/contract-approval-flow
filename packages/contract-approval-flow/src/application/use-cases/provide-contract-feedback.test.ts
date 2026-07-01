import { describe, expect, it } from 'vitest';

import { InvalidContractDraftStateError } from '../errors/invalid-contract-draft-state-error';
import { ResourceNotFoundError } from '../errors/resource-not-found-error';
import { UnauthorizedAccessError } from '../errors/unauthorized-access-error';
import { createProvideContractFeedbackUseCase } from './provide-contract-feedback';
import {
	createContractDraft,
	createContractDraftStore,
	createFeedbackStore,
	salesperson,
	supervisor
} from './test-support';

describe('provideContractFeedback', () => {
	it('stores feedback and marks a submitted draft as reviewed', async () => {
		const draft = createContractDraft({ status: 'submitted' });
		const contractDrafts = createContractDraftStore([draft]);
		const feedback = createFeedbackStore();
		const provideFeedback = createProvideContractFeedbackUseCase({ contractDrafts, feedback });

		await provideFeedback({
			author: supervisor,
			contractDraftId: draft.id,
			message: 'Please adjust the pricing.'
		});

		expect(feedback.created).toEqual([
			{
				author: supervisor,
				message: 'Please adjust the pricing.',
				subject: draft
			}
		]);
		expect(contractDrafts.updated).toEqual([{ ...draft, status: 'reviewed' }]);
	});

	it('rejects feedback from salespeople', async () => {
		const draft = createContractDraft({ status: 'submitted' });
		const feedback = createFeedbackStore();
		const provideFeedback = createProvideContractFeedbackUseCase({
			contractDrafts: createContractDraftStore([draft]),
			feedback
		});

		await expect(
			provideFeedback({
				author: salesperson,
				contractDraftId: draft.id,
				message: 'Please adjust the pricing.'
			})
		).rejects.toBeInstanceOf(UnauthorizedAccessError);
		expect(feedback.created).toEqual([]);
	});

	it('rejects feedback for missing contract drafts', async () => {
		const provideFeedback = createProvideContractFeedbackUseCase({
			contractDrafts: createContractDraftStore(),
			feedback: createFeedbackStore()
		});

		await expect(
			provideFeedback({
				author: supervisor,
				contractDraftId: 'missing',
				message: 'Please adjust the pricing.'
			})
		).rejects.toBeInstanceOf(ResourceNotFoundError);
	});

	it('rejects feedback for drafts that are not submitted', async () => {
		const draft = createContractDraft({ status: 'draft' });
		const provideFeedback = createProvideContractFeedbackUseCase({
			contractDrafts: createContractDraftStore([draft]),
			feedback: createFeedbackStore()
		});

		await expect(
			provideFeedback({
				author: supervisor,
				contractDraftId: draft.id,
				message: 'Please adjust the pricing.'
			})
		).rejects.toBeInstanceOf(InvalidContractDraftStateError);
	});
});
