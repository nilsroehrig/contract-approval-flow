import type { Employee } from '../../domain/employee';

export type ProvideContractFeedbackCommand = {
	author: Employee;
	contractDraftId: string;
	message: string;
};

export type PortForProvidingContractFeedback = (
	command: ProvideContractFeedbackCommand
) => Promise<void>;
