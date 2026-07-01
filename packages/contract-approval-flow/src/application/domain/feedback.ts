import type { ContractDraft } from './contract-draft';
import type { Employee } from './employee';

export type Feedback = {
	id: string;
	author: Employee;
	message: string;
	subject: ContractDraft;
};
