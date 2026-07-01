import { resolve } from 'node:path';
import { createDatabaseClient } from 'database/client';
import { migrateDatabase } from 'database/migrate';
import { seedDemoData } from 'database/seeds';
import {
	createDeleteContractDraftUseCase,
	createDraftContractUseCase,
	createEditContractDraftUseCase,
	createReworkContractDraftUseCase,
	createSubmitContractDraftForApprovalUseCase,
	createViewContractDraftsUseCase,
	createWithdrawContractDraftUseCase
} from 'contract-approval-flow/use-cases';
import { isSalesperson } from 'contract-approval-flow/domain';
import { createSqliteCustomerAdapter } from '$lib/adapters/sqlite-customers';
import { createSqliteEmployeeAdapter } from '$lib/adapters/sqlite-employees';
import { createSqliteContractDraftAdapter } from '$lib/adapters/sqlite-contract-drafts';

export const salesfrontUserCookieName = 'salesfront_user';

type CookieReader = {
	get(name: string): string | undefined;
};

const sqliteClient = createDatabaseClient({
	url: process.env.SALESFRONT_DATABASE_URL ?? resolve(process.cwd(), '.salesfront.db')
});
migrateDatabase(sqliteClient);
const contractDrafts = createSqliteContractDraftAdapter({ db: sqliteClient.db });
const customers = createSqliteCustomerAdapter({ db: sqliteClient.db });
const employees = createSqliteEmployeeAdapter({ db: sqliteClient.db });

const ports = {
	deleteContractDraft: createDeleteContractDraftUseCase({ contractDrafts }),
	draftContract: createDraftContractUseCase({ contractDrafts }),
	editContractDraft: createEditContractDraftUseCase({ contractDrafts }),
	viewContractDrafts: createViewContractDraftsUseCase({ contractDrafts }),
	submitContractDraftForApproval: createSubmitContractDraftForApprovalUseCase({ contractDrafts }),
	reworkContractDraft: createReworkContractDraftUseCase({ contractDrafts }),
	withdrawContractDraft: createWithdrawContractDraftUseCase({ contractDrafts })
};

const support = {
	listLoginOptions: () => employees.list(),
	listCustomers: () => customers.list(),
	listCustomersForSegment: (segmentId: string) => customers.listBySegment(segmentId),
	findCustomer: (customerId: string) => customers.findById(customerId),
	findLoginUser: (userId: string) => employees.findById(userId)
};

export async function seedSalesfrontDemoData() {
	seedDemoData(sqliteClient);
}

export async function createSalesfrontRequestContext(
	cookies: CookieReader
): Promise<App.Locals['salesfront']> {
	const currentUserId = cookies.get(salesfrontUserCookieName);
	const currentUser = currentUserId ? await employees.findById(currentUserId) : undefined;

	return {
		currentEmployee: currentUser && isSalesperson(currentUser) ? currentUser : undefined,
		ports,
		support
	};
}
