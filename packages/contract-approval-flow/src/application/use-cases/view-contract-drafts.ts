import { isSalesperson } from '../domain/employee';
import { UnauthorizedAccessError } from '../errors/unauthorized-access-error';
import type { PortForViewingContractDrafts } from '../ports/in/view-contract-drafts';
import type { PortForManagingContractDrafts } from '../ports/out/manage-contract-drafts';

type ViewContractDraftsDependencies = {
	contractDrafts: PortForManagingContractDrafts;
};

export function createViewContractDraftsUseCase(
	dependencies: ViewContractDraftsDependencies
): PortForViewingContractDrafts {
	return async function viewContractDrafts({ requester }) {
		if (!isSalesperson(requester)) {
			throw new UnauthorizedAccessError('only_salespeople_can_view_contract_drafts');
		}

		return dependencies.contractDrafts.listByAuthor(requester.id);
	};
}
