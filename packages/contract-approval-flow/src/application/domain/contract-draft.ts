import type { ContractDetails } from './contract';
import type { Customer } from './customer';
import type { Employee } from './employee';

export type ContractDraftStatus = 'draft' | 'submitted' | 'reviewed' | 'reworked' | 'signed-off';

export type ContractDraft = {
	id: string;
	author: Employee;
	customer: Customer;
	details: ContractDetails;
	status: ContractDraftStatus;
};
