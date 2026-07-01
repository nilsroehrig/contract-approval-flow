import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { Contract, Customer, Employee } from 'contract-approval-flow/domain';
import type { ContractInsert, PortForManagingContracts } from 'contract-approval-flow/ports/out';
import type { DatabaseClient } from 'database/client';
import {
	contractDrafts,
	contracts,
	customerSegments,
	customers,
	employees,
	type ContractRow,
	type NewContractRow
} from 'database/schema';

type Dependencies = {
	db: DatabaseClient['db'];
};

export function createSqliteContractAdapter(dependencies: Dependencies): PortForManagingContracts {
	return {
		async create(contract) {
			dependencies.db.insert(contracts).values(toNewContractRow(contract)).run();
		},

		async findById(contractId) {
			const row = dependencies.db
				.select()
				.from(contracts)
				.where(eq(contracts.id, contractId))
				.get();

			return row === undefined ? undefined : hydrateContract(dependencies, row);
		},

		async signOffContractDraft(command) {
			dependencies.db.transaction((transaction) => {
				transaction
					.insert(contracts)
					.values(toNewContractRow(command.contract))
					.run();
				transaction
					.update(contractDrafts)
					.set({ status: command.contractDraft.status })
					.where(eq(contractDrafts.id, command.contractDraft.id))
					.run();
			});
		}
	};
}

function toNewContractRow(contract: ContractInsert): NewContractRow {
	return {
		id: randomUUID(),
		authorId: contract.author.id,
		approverId: contract.approver.id,
		customerId: contract.customer.id,
		details: contract.details
	};
}

function hydrateContract(dependencies: Dependencies, row: ContractRow): Contract {
	const author = loadEmployee(dependencies, row.authorId);
	const approver = loadEmployee(dependencies, row.approverId);
	const customer = loadCustomer(dependencies, row.customerId);

	if (!author) {
		throw new Error(`Contract ${row.id} references missing author ${row.authorId}`);
	}

	if (!approver) {
		throw new Error(`Contract ${row.id} references missing approver ${row.approverId}`);
	}

	if (!customer) {
		throw new Error(`Contract ${row.id} references missing customer ${row.customerId}`);
	}

	return {
		id: row.id,
		author,
		approver,
		customer,
		details: row.details
	};
}

function loadEmployee(dependencies: Dependencies, employeeId: string): Employee | undefined {
	const row = dependencies.db
		.select({ employee: employees, segment: customerSegments })
		.from(employees)
		.leftJoin(customerSegments, eq(employees.servedSegmentId, customerSegments.id))
		.where(eq(employees.id, employeeId))
		.get();

	if (!row) {
		return undefined;
	}

	if (row.employee.role === 'sales supervisor') {
		return {
			id: row.employee.id,
			name: row.employee.name,
			role: 'sales supervisor'
		};
	}

	if (!row.segment) {
		throw new Error(`Salesperson ${row.employee.id} has no served segment`);
	}

	return {
		id: row.employee.id,
		name: row.employee.name,
		role: 'salesperson',
		servedSegment: {
			id: row.segment.id,
			name: row.segment.name
		}
	};
}

function loadCustomer(dependencies: Dependencies, customerId: string): Customer | undefined {
	const row = dependencies.db
		.select({ customer: customers, segment: customerSegments })
		.from(customers)
		.innerJoin(customerSegments, eq(customers.segmentId, customerSegments.id))
		.where(eq(customers.id, customerId))
		.get();

	if (!row) {
		return undefined;
	}

	return {
		id: row.customer.id,
		name: row.customer.name,
		segment: {
			id: row.segment.id,
			name: row.segment.name
		}
	};
}
