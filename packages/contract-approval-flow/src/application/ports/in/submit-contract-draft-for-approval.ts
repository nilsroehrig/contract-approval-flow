import type { Employee } from '../../domain/employee';

export type SubmitContractDraftForApprovalCommand = {
	author: Employee;
	contractDraftId: string;
};

export type PortForSubmittingContractDraftsForApproval = (
	command: SubmitContractDraftForApprovalCommand
) => Promise<void>;
