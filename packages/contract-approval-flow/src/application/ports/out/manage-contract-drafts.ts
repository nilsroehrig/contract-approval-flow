import type { ContractDraft } from '../../domain/contract-draft';

export type ContractDraftInsert = Omit<ContractDraft, 'id'>;

export type PortForManagingContractDrafts = {
	create(contractDraftInsert: ContractDraftInsert): Promise<void>;
	findById(contractDraftId: string): Promise<ContractDraft | undefined>;
	update(contractDraft: ContractDraft): Promise<void>;
	delete(contractDraftId: string): Promise<void>;
	listByAuthor(authorId: string): Promise<ContractDraft[]>;
};
