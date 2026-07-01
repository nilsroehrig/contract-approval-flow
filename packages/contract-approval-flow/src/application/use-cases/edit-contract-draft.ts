import { InvalidContractDraftStateError } from '../errors/invalid-contract-draft-state-error';
import { ResourceNotFoundError } from '../errors/resource-not-found-error';
import { UnauthorizedAccessError } from '../errors/unauthorized-access-error';
import type { PortForEditingContractDrafts } from '../ports/in/edit-contract-draft';
import type { PortForManagingContractDrafts } from '../ports/out/manage-contract-drafts';

type EditContractDraftDependencies = {
	contractDrafts: PortForManagingContractDrafts;
};

export function createEditContractDraftUseCase(
	dependencies: EditContractDraftDependencies
): PortForEditingContractDrafts {
	return async function editContractDraft({ author, contractDraftId, details }) {
		const contractDraft = await dependencies.contractDrafts.findById(contractDraftId);

		if (!contractDraft) {
			throw new ResourceNotFoundError('contract_draft_not_found', contractDraftId);
		}

		if (contractDraft.author.id !== author.id) {
			throw new UnauthorizedAccessError('only_draft_authors_can_edit_contract_drafts');
		}

		if (contractDraft.status !== 'draft') {
			throw new InvalidContractDraftStateError(
				'contract_draft_cannot_be_edited',
				contractDraft.status
			);
		}

		await dependencies.contractDrafts.update({
			...contractDraft,
			details
		});
	};
}
