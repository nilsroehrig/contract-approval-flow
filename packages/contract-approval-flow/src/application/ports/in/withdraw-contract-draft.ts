import type { Employee } from '../../domain/employee';

export type WithdrawContractDraftCommand = {
	author: Employee;
	contractDraftId: string;
};

export type PortForWithdrawingContractDrafts = (
	command: WithdrawContractDraftCommand
) => Promise<void>;
