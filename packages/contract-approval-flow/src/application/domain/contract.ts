import type { Customer } from './customer';
import type { Employee } from './employee';

export type ContractDetails = Record<string, unknown>;

export type Contract = {
	id: string;
	author: Employee;
	approver: Employee;
	customer: Customer;
	details: ContractDetails;
};
