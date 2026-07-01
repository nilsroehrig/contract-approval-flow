import type {
	PortForDeletingContractDrafts,
	PortForDraftingContracts,
	PortForEditingContractDrafts,
	PortForReworkingContractDrafts,
	PortForSubmittingContractDraftsForApproval,
	PortForViewingContractDrafts,
	PortForWithdrawingContractDrafts
} from 'contract-approval-flow/ports/in';
import type { Customer, Employee } from 'contract-approval-flow/domain';

declare global {
	namespace App {
		interface Locals {
			salesfront: {
				currentEmployee?: Employee;
				ports: {
					deleteContractDraft: PortForDeletingContractDrafts;
					draftContract: PortForDraftingContracts;
					editContractDraft: PortForEditingContractDrafts;
					viewContractDrafts: PortForViewingContractDrafts;
					submitContractDraftForApproval: PortForSubmittingContractDraftsForApproval;
					reworkContractDraft: PortForReworkingContractDrafts;
					withdrawContractDraft: PortForWithdrawingContractDrafts;
				};
				support: {
					listLoginOptions(): Promise<Employee[]>;
					listCustomers(): Promise<Customer[]>;
					listCustomersForSegment(segmentId: string): Promise<Customer[]>;
					findCustomer(customerId: string): Promise<Customer | undefined>;
					findLoginUser(userId: string): Promise<Employee | undefined>;
				};
			};
		}
	}
}

export {};
