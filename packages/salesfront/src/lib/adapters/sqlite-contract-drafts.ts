import { randomUUID } from 'node:crypto';
import { asc, eq } from 'drizzle-orm';
import type { ContractDraft, Customer, Employee } from 'contract-approval-flow/domain';
import type {
	ContractDraftInsert,
	PortForManagingContractDrafts
} from 'contract-approval-flow/ports/out';
import type { DatabaseClient } from 'database/client';
import {
	contractDrafts,
	customerSegments,
	customers,
	employees,
	type ContractDraftRow,
	type CustomerSegmentRow,
	type CustomerRow,
	type EmployeeRow,
	type NewContractDraftRow
} from 'database/schema';

type Dependencies = {
	db: DatabaseClient['db'];
};

export function createSqliteContractDraftAdapter(
	dependencies: Dependencies
): PortForManagingContractDrafts {
	return {
		async create(contractDraftInsert) {
			dependencies.db
				.insert(contractDrafts)
				.values(toNewContractDraftRow(contractDraftInsert))
				.run();
		},

		async findById(contractDraftId) {
			const row = dependencies.db
				.select()
				.from(contractDrafts)
				.where(eq(contractDrafts.id, contractDraftId))
				.get();

			return row === undefined ? undefined : hydrateContractDraft(dependencies, row);
		},

		async update(contractDraft) {
			dependencies.db
				.insert(contractDrafts)
				.values(toContractDraftRow(contractDraft))
				.onConflictDoUpdate({
					target: contractDrafts.id,
					set: toContractDraftRow(contractDraft)
				})
				.run();
		},

		async delete(contractDraftId) {
			dependencies.db.delete(contractDrafts).where(eq(contractDrafts.id, contractDraftId)).run();
		},

		async listByAuthor(authorId) {
			return dependencies.db
				.select()
				.from(contractDrafts)
				.where(eq(contractDrafts.authorId, authorId))
				.orderBy(asc(contractDrafts.id))
				.all()
				.map((row) => hydrateContractDraft(dependencies, row));
		}
	};
}

function toNewContractDraftRow(contractDraft: ContractDraftInsert): NewContractDraftRow {
	return {
		id: randomUUID(),
		authorId: contractDraft.author.id,
		customerId: contractDraft.customer.id,
		details: contractDraft.details,
		status: contractDraft.status
	};
}

function toContractDraftRow(contractDraft: ContractDraft): NewContractDraftRow {
	return {
		id: contractDraft.id,
		authorId: contractDraft.author.id,
		customerId: contractDraft.customer.id,
		details: contractDraft.details,
		status: contractDraft.status
	};
}

function hydrateContractDraft(dependencies: Dependencies, row: ContractDraftRow): ContractDraft {
	const author = dependencies.db
		.select({ employee: employees, segment: customerSegments })
		.from(employees)
		.leftJoin(customerSegments, eq(employees.servedSegmentId, customerSegments.id))
		.where(eq(employees.id, row.authorId))
		.get();
	const customer = dependencies.db
		.select({ customer: customers, segment: customerSegments })
		.from(customers)
		.innerJoin(customerSegments, eq(customers.segmentId, customerSegments.id))
		.where(eq(customers.id, row.customerId))
		.get();

	if (author === undefined) {
		throw new Error(`Contract draft ${row.id} references missing author ${row.authorId}`);
	}

	if (customer === undefined) {
		throw new Error(`Contract draft ${row.id} references missing customer ${row.customerId}`);
	}

	return {
		id: row.id,
		author: toEmployee(author),
		customer: toCustomer(customer),
		details: row.details,
		status: row.status
	};
}

function toEmployee(row: { employee: EmployeeRow; segment: CustomerSegmentRow | null }): Employee {
	if (row.employee.role === 'sales supervisor') {
		return {
			id: row.employee.id,
			name: row.employee.name,
			role: 'sales supervisor'
		};
	}

	if (row.segment === null) {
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

function toCustomer(row: { customer: CustomerRow; segment: CustomerSegmentRow }): Customer {
	return {
		id: row.customer.id,
		name: row.customer.name,
		segment: {
			id: row.segment.id,
			name: row.segment.name
		}
	};
}
