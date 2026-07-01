import { InvalidContractDraftStateError } from '../errors/invalid-contract-draft-state-error';
import { ResourceNotFoundError } from '../errors/resource-not-found-error';
import { UnauthorizedAccessError } from '../errors/unauthorized-access-error';
import type { PortForDeletingContractDrafts } from '../ports/in/delete-contract-draft';
import type { PortForManagingContractDrafts } from '../ports/out/manage-contract-drafts';

type DeleteContractDraftDependencies = {
	contractDrafts: PortForManagingContractDrafts;
};

export function createDeleteContractDraftUseCase(
	dependencies: DeleteContractDraftDependencies
): PortForDeletingContractDrafts {
	return async function deleteContractDraft({ author, contractDraftId }) {
		const contractDraft = await dependencies.contractDrafts.findById(contractDraftId);

		if (!contractDraft) {
			throw new ResourceNotFoundError('contract_draft_not_found', contractDraftId);
		}

		if (contractDraft.author.id !== author.id) {
			throw new UnauthorizedAccessError('only_draft_authors_can_delete_contract_drafts');
		}

		if (contractDraft.status !== 'draft' && contractDraft.status !== 'reworked') {
			throw new InvalidContractDraftStateError(
				'contract_draft_cannot_be_deleted',
				contractDraft.status
			);
		}

		await dependencies.contractDrafts.delete(contractDraft.id);
	};
}
