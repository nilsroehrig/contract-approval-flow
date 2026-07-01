import type { ContractDraft } from '../../domain/contract-draft';
import type { Employee } from '../../domain/employee';

export type ViewContractDraftsCommand = {
	requester: Employee;
};

export type PortForViewingContractDrafts = (
	command: ViewContractDraftsCommand
) => Promise<ContractDraft[]>;
