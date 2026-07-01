import type { ContractDetails } from '../../domain/contract';
import type { Employee } from '../../domain/employee';

export type EditContractDraftCommand = {
	author: Employee;
	contractDraftId: string;
	details: ContractDetails;
};

export type PortForEditingContractDrafts = (command: EditContractDraftCommand) => Promise<void>;
