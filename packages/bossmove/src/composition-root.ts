import { resolve } from 'node:path';
import { asFunction, asValue, createContainer, InjectionMode, type AwilixContainer } from 'awilix';
import { createApproveContractDraftUseCase, createSendContractToCustomerUseCase } from 'contract-approval-flow/use-cases';
import type {
	PortForApprovingContractDrafts,
	PortForSendingContractsToCustomersUseCase
} from 'contract-approval-flow/ports/in';
import type {
	PortForDeliveringContractsToCustomers,
	PortForManagingContractDrafts,
	PortForManagingContracts
} from 'contract-approval-flow/ports/out';
import type { DatabaseClient } from 'database/client';
import { createDatabaseClient } from 'database/client';
import { migrateDatabase } from 'database/migrate';
import { seedDemoData } from 'database/seeds';
import { createDiskEmailProvider, type DiskEmailProvider } from './adapters/disk-email-provider';
import { createEmailContractDeliveryAdapter } from './adapters/email-contract-delivery';
import { renderContractPdf } from './adapters/pdf-contract-renderer';
import { createSqliteContractDraftAdapter } from './adapters/sqlite-contract-drafts';
import { createSqliteContractAdapter } from './adapters/sqlite-contracts';
import { createSqliteEmployeeAdapter, type BossMoveEmployeeStore } from './adapters/sqlite-employees';

export type BossMoveCradle = {
	databaseClient: DatabaseClient;
	db: DatabaseClient['db'];
	outboxDirectory: string;
	recipient: string;
	renderPdf: typeof renderContractPdf;
	contractDrafts: PortForManagingContractDrafts;
	contracts: PortForManagingContracts;
	employees: BossMoveEmployeeStore;
	emailProvider: DiskEmailProvider;
	contractDelivery: PortForDeliveringContractsToCustomers;
	approveContractDraft: PortForApprovingContractDrafts;
	sendContractToCustomer: PortForSendingContractsToCustomersUseCase;
};

export type BossMoveContainer = AwilixContainer<BossMoveCradle>;

type Options = {
	databaseClient?: DatabaseClient;
	outboxDirectory?: string;
	deliveryRecipient?: string;
};

export function createBossMoveCompositionRoot(options: Options = {}): BossMoveContainer {
	const databaseClient = options.databaseClient ?? createDatabaseClient({
		url: process.env.BOSSMOVE_DATABASE_URL ?? resolve(process.cwd(), '.bossmove.db')
	});
	migrateDatabase(databaseClient);
	seedDemoData(databaseClient);
	const outboxDirectory = options.outboxDirectory ?? process.env.BOSSMOVE_OUTBOX_DIR ?? resolve(process.cwd(), '.bossmove-outbox');
	const recipient = options.deliveryRecipient ?? process.env.BOSSMOVE_DELIVERY_RECIPIENT ?? 'customer-demo@example.test';

	return createContainer<BossMoveCradle>({
		injectionMode: InjectionMode.PROXY,
		strict: true
	}).register({
		databaseClient: asValue(databaseClient),
		db: asValue(databaseClient.db),
		outboxDirectory: asValue(outboxDirectory),
		recipient: asValue(recipient),
		renderPdf: asValue(renderContractPdf),
		contractDrafts: asFunction(createSqliteContractDraftAdapter),
		contracts: asFunction(createSqliteContractAdapter),
		employees: asFunction(createSqliteEmployeeAdapter),
		emailProvider: asFunction(createDiskEmailProvider),
		contractDelivery: asFunction(createEmailContractDeliveryAdapter),
		approveContractDraft: asFunction(createApproveContractDraftUseCase),
		sendContractToCustomer: asFunction(createSendContractToCustomerUseCase)
	});
}
