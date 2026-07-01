import { InvalidContractDraftStateError } from '../errors/invalid-contract-draft-state-error';
import { ResourceNotFoundError } from '../errors/resource-not-found-error';
import { UnauthorizedAccessError } from '../errors/unauthorized-access-error';
import type { PortForReworkingContractDrafts } from '../ports/in/rework-contract-draft';
import type { PortForManagingContractDrafts } from '../ports/out/manage-contract-drafts';

type ReworkContractDraftDependencies = {
	contractDrafts: PortForManagingContractDrafts;
};

export function createReworkContractDraftUseCase(
	dependencies: ReworkContractDraftDependencies
): PortForReworkingContractDrafts {
	return async function reworkContractDraft({ author, contractDraftId, details }) {
		const contractDraft = await dependencies.contractDrafts.findById(contractDraftId);

		if (!contractDraft) {
			throw new ResourceNotFoundError('contract_draft_not_found', contractDraftId);
		}

		if (contractDraft.author.id !== author.id) {
			throw new UnauthorizedAccessError('only_draft_authors_can_rework_contract_drafts');
		}

		if (contractDraft.status !== 'reviewed') {
			throw new InvalidContractDraftStateError(
				'contract_draft_cannot_be_reworked',
				contractDraft.status
			);
		}

		await dependencies.contractDrafts.update({
			...contractDraft,
			details,
			status: 'reworked'
		});
	};
}
