import type { Contract } from '../../domain/contract';
import type { ContractDraft } from '../../domain/contract-draft';

export type ContractInsert = Omit<Contract, 'id'>;

export type SignOffContractDraftCommand = {
	contractDraft: ContractDraft;
	contract: ContractInsert;
};

export type PortForManagingContracts = {
	create(contract: ContractInsert): Promise<void>;
	findById(contractId: string): Promise<Contract | undefined>;
	signOffContractDraft(command: SignOffContractDraftCommand): Promise<void>;
};
