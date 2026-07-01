import { isSalesSupervisor } from '../domain/employee';
import { InvalidContractDraftStateError } from '../errors/invalid-contract-draft-state-error';
import { ResourceNotFoundError } from '../errors/resource-not-found-error';
import { UnauthorizedAccessError } from '../errors/unauthorized-access-error';
import type { PortForProvidingContractFeedback } from '../ports/in/provide-contract-feedback';
import type { PortForManagingContractFeedback } from '../ports/out/manage-contract-feedback';
import type { PortForManagingContractDrafts } from '../ports/out/manage-contract-drafts';

type ProvideContractFeedbackDependencies = {
	contractDrafts: PortForManagingContractDrafts;
	feedback: PortForManagingContractFeedback;
};

export function createProvideContractFeedbackUseCase(
	dependencies: ProvideContractFeedbackDependencies
): PortForProvidingContractFeedback {
	return async function provideContractFeedback({ author, contractDraftId, message }) {
		if (!isSalesSupervisor(author)) {
			throw new UnauthorizedAccessError('only_sales_supervisors_can_provide_feedback');
		}

		const contractDraft = await dependencies.contractDrafts.findById(contractDraftId);

		if (!contractDraft) {
			throw new ResourceNotFoundError('contract_draft_not_found', contractDraftId);
		}

		if (contractDraft.status !== 'submitted') {
			throw new InvalidContractDraftStateError(
				'contract_draft_cannot_receive_feedback',
				contractDraft.status
			);
		}

		await dependencies.feedback.create({
			author,
			message,
			subject: contractDraft
		});
		await dependencies.contractDrafts.update({
			...contractDraft,
			status: 'reviewed'
		});
	};
}
