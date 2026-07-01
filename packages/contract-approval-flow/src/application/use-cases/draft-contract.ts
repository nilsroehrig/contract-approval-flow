import { isSalesperson } from '../domain/employee';
import { UnauthorizedAccessError } from '../errors/unauthorized-access-error';
import type { PortForDraftingContracts } from '../ports/in/draft-contract';
import type { PortForManagingContractDrafts } from '../ports/out/manage-contract-drafts';

type DraftContractDependencies = {
	contractDrafts: PortForManagingContractDrafts;
};

export function createDraftContractUseCase(
	dependencies: DraftContractDependencies
): PortForDraftingContracts {
	return async function draftContract({ author, customer, details }) {
		if (!isSalesperson(author)) {
			throw new UnauthorizedAccessError('only_salespeople_can_draft_contracts');
		}

		if (author.servedSegment.id !== customer.segment.id) {
			throw new UnauthorizedAccessError('salesperson_does_not_serve_customer_segment');
		}

		await dependencies.contractDrafts.create({
			author,
			customer,
			details,
			status: 'draft'
		});
	};
}
