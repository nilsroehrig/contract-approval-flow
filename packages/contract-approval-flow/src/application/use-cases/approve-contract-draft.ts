import { isSalesSupervisor } from '../domain/employee';
import { InvalidContractDraftStateError } from '../errors/invalid-contract-draft-state-error';
import { ResourceNotFoundError } from '../errors/resource-not-found-error';
import { UnauthorizedAccessError } from '../errors/unauthorized-access-error';
import type { PortForApprovingContractDrafts } from '../ports/in/approve-contract-draft';
import type { PortForManagingContractDrafts } from '../ports/out/manage-contract-drafts';
import type { PortForManagingContracts } from '../ports/out/manage-contracts';

type ApproveContractDraftDependencies = {
	contractDrafts: PortForManagingContractDrafts;
	contracts: PortForManagingContracts;
};

export function createApproveContractDraftUseCase(
	dependencies: ApproveContractDraftDependencies
): PortForApprovingContractDrafts {
	return async function approveContractDraft({ approver, contractDraftId }) {
		if (!isSalesSupervisor(approver)) {
			throw new UnauthorizedAccessError('only_sales_supervisors_can_approve_contract_drafts');
		}

		const contractDraft = await dependencies.contractDrafts.findById(contractDraftId);

		if (!contractDraft) {
			throw new ResourceNotFoundError('contract_draft_not_found', contractDraftId);
		}
		if (contractDraft.status !== 'submitted') {
			throw new InvalidContractDraftStateError(
				'contract_draft_cannot_be_approved',
				contractDraft.status
			);
		}

		await dependencies.contracts.signOffContractDraft({
			contractDraft: {
				...contractDraft,
				status: 'signed-off'
			},
			contract: {
				approver,
				author: contractDraft.author,
				customer: contractDraft.customer,
				details: contractDraft.details
			}
		});
	};
}
