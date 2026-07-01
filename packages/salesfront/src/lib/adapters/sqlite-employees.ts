import { eq } from 'drizzle-orm';
import type { Employee } from 'contract-approval-flow/domain';
import type { DatabaseClient } from 'database/client';
import {
	customerSegments,
	employees,
	type CustomerSegmentRow,
	type EmployeeRow
} from 'database/schema';

export type SalesfrontEmployeeStore = {
	findById(employeeId: string): Promise<Employee | undefined>;
	list(): Promise<Employee[]>;
};

type Dependencies = {
	db: DatabaseClient['db'];
};

export function createSqliteEmployeeAdapter(dependencies: Dependencies): SalesfrontEmployeeStore {
	return {
		async findById(employeeId) {
			const row = dependencies.db
				.select({ employee: employees, segment: customerSegments })
				.from(employees)
				.leftJoin(customerSegments, eq(employees.servedSegmentId, customerSegments.id))
				.where(eq(employees.id, employeeId))
				.get();
			return row ? mapEmployee(row) : undefined;
		},

		async list() {
			return dependencies.db
				.select({ employee: employees, segment: customerSegments })
				.from(employees)
				.leftJoin(customerSegments, eq(employees.servedSegmentId, customerSegments.id))
				.all()
				.map(mapEmployee);
		}
	};
}

function mapEmployee(row: { employee: EmployeeRow; segment: CustomerSegmentRow | null }): Employee {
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
