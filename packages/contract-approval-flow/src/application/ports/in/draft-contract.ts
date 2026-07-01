import type { ContractDetails } from '../../domain/contract';
import type { Customer } from '../../domain/customer';
import type { Employee } from '../../domain/employee';

export type DraftContractCommand = {
	author: Employee;
	customer: Customer;
	details: ContractDetails;
};

export type PortForDraftingContracts = (command: DraftContractCommand) => Promise<void>;
