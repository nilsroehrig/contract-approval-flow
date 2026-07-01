import type { Contract, ContractDetails } from '../domain/contract';
import type { ContractDraft } from '../domain/contract-draft';
import type { Customer } from '../domain/customer';
import type { Employee } from '../domain/employee';
import type { Feedback } from '../domain/feedback';

export const enterpriseSegment = { id: 'enterprise', name: 'Enterprise' };
export const midMarketSegment = { id: 'mid-market', name: 'Mid-market' };

export const salesperson: Employee = {
	id: 'salesperson-1',
	name: 'Salesperson One',
	role: 'salesperson',
	servedSegment: enterpriseSegment
};
export const otherSalesperson: Employee = {
	id: 'salesperson-2',
	name: 'Salesperson Two',
	role: 'salesperson',
	servedSegment: midMarketSegment
};
export const supervisor: Employee = {
	id: 'supervisor-1',
	name: 'Supervisor One',
	role: 'sales supervisor'
};
export const customer: Customer = {
	id: 'customer-1',
	name: 'Customer One',
	segment: enterpriseSegment
};

export const details: ContractDetails = { title: 'Framework agreement' };
export const changedDetails: ContractDetails = {
	title: 'Updated framework agreement'
};

export function createContractDraft(overrides: Partial<ContractDraft> = {}): ContractDraft {
	return {
		author: salesperson,
		customer,
		details,
		id: 'draft-1',
		status: 'draft',
		...overrides
	};
}

export function createContract(overrides: Partial<Contract> = {}): Contract {
	return {
		approver: supervisor,
		author: salesperson,
		customer,
		details,
		id: 'contract-1',
		...overrides
	};
}

export function createContractDraftStore(initialDrafts: ContractDraft[] = []) {
	const drafts = new Map(initialDrafts.map((draft) => [draft.id, draft] as const));

	return {
		created: [] as unknown[],
		updated: [] as ContractDraft[],
		deleted: [] as string[],

		async create(contractDraftInsert: unknown) {
			this.created.push(contractDraftInsert);
		},

		async findById(contractDraftId: string) {
			return drafts.get(contractDraftId);
		},

		async update(contractDraft: ContractDraft) {
			this.updated.push(contractDraft);
			drafts.set(contractDraft.id, contractDraft);
		},

		async delete(contractDraftId: string) {
			this.deleted.push(contractDraftId);
			drafts.delete(contractDraftId);
		},

		async listByAuthor(authorId: string) {
			return Array.from(drafts.values()).filter((draft) => draft.author.id === authorId);
		}
	};
}

export function createFeedbackStore() {
	return {
		created: [] as unknown[],

		async create(feedback: Feedback) {
			this.created.push(feedback);
		}
	};
}

export function createContractStore(initialContracts: Contract[] = []) {
	const contracts = new Map(initialContracts.map((contract) => [contract.id, contract] as const));

	return {
		created: [] as unknown[],
		signedOffDrafts: [] as unknown[],

		async create(contract: unknown) {
			this.created.push(contract);
		},

		async signOffContractDraft(command: unknown) {
			this.signedOffDrafts.push(command);
		},

		async findById(contractId: string) {
			return contracts.get(contractId);
		}
	};
}

export function createContractDelivery() {
	return {
		delivered: [] as Contract[],

		async deliver(contract: Contract) {
			this.delivered.push(contract);
		}
	};
}
