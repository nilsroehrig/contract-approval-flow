import { InvalidContractDraftStateError } from '../errors/invalid-contract-draft-state-error';
import { ResourceNotFoundError } from '../errors/resource-not-found-error';
import { UnauthorizedAccessError } from '../errors/unauthorized-access-error';
import type { PortForWithdrawingContractDrafts } from '../ports/in/withdraw-contract-draft';
import type { PortForManagingContractDrafts } from '../ports/out/manage-contract-drafts';

type WithdrawContractDraftDependencies = {
	contractDrafts: PortForManagingContractDrafts;
};

export function createWithdrawContractDraftUseCase(
	dependencies: WithdrawContractDraftDependencies
): PortForWithdrawingContractDrafts {
	return async function withdrawContractDraft({ author, contractDraftId }) {
		const contractDraft = await dependencies.contractDrafts.findById(contractDraftId);

		if (!contractDraft) {
			throw new ResourceNotFoundError('contract_draft_not_found', contractDraftId);
		}

		if (contractDraft.author.id !== author.id) {
			throw new UnauthorizedAccessError('only_draft_authors_can_withdraw_contract_drafts');
		}

		if (contractDraft.status !== 'submitted') {
			throw new InvalidContractDraftStateError(
				'contract_draft_cannot_be_withdrawn',
				contractDraft.status
			);
		}

		await dependencies.contractDrafts.update({
			...contractDraft,
			status: 'draft'
		});
	};
}
