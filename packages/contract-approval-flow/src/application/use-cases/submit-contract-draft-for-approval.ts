import { InvalidContractDraftStateError } from '../errors/invalid-contract-draft-state-error';
import { ResourceNotFoundError } from '../errors/resource-not-found-error';
import { UnauthorizedAccessError } from '../errors/unauthorized-access-error';
import type { PortForSubmittingContractDraftsForApproval } from '../ports/in/submit-contract-draft-for-approval';
import type { PortForManagingContractDrafts } from '../ports/out/manage-contract-drafts';

type SubmitContractDraftForApprovalDependencies = {
	contractDrafts: PortForManagingContractDrafts;
};

export function createSubmitContractDraftForApprovalUseCase(
	dependencies: SubmitContractDraftForApprovalDependencies
): PortForSubmittingContractDraftsForApproval {
	return async function submitContractDraftForApproval({ author, contractDraftId }) {
		const contractDraft = await dependencies.contractDrafts.findById(contractDraftId);

		if (!contractDraft) {
			throw new ResourceNotFoundError('contract_draft_not_found', contractDraftId);
		}

		if (contractDraft.author.id !== author.id) {
			throw new UnauthorizedAccessError('only_draft_authors_can_submit_contract_drafts');
		}

		if (contractDraft.status !== 'draft' && contractDraft.status !== 'reworked') {
			throw new InvalidContractDraftStateError(
				'contract_draft_cannot_be_submitted',
				contractDraft.status
			);
		}

		await dependencies.contractDrafts.update({
			...contractDraft,
			status: 'submitted'
		});
	};
}
