import type { Employee } from '../../domain/employee';

export type SendContractToCustomerCommand = {
	sender: Employee;
	contractId: string;
};

export type PortForSendingContractsToCustomers = (
	command: SendContractToCustomerCommand
) => Promise<void>;
