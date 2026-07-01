import type { Employee } from '../../domain/employee';

export type DeleteContractDraftCommand = {
	author: Employee;
	contractDraftId: string;
};

export type PortForDeletingContractDrafts = (command: DeleteContractDraftCommand) => Promise<void>;
