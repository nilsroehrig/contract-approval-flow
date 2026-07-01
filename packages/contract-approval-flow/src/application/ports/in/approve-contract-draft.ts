import type { Employee } from '../../domain/employee';

export type ApproveContractDraftCommand = {
	approver: Employee;
	contractDraftId: string;
};

export type PortForApprovingContractDrafts = (
	command: ApproveContractDraftCommand
) => Promise<void>;
