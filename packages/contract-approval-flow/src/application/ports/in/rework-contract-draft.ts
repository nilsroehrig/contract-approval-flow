import type { ContractDetails } from '../../domain/contract';
import type { Employee } from '../../domain/employee';

export type ReworkContractDraftCommand = {
	author: Employee;
	contractDraftId: string;
	details: ContractDetails;
};

export type PortForReworkingContractDrafts = (command: ReworkContractDraftCommand) => Promise<void>;
