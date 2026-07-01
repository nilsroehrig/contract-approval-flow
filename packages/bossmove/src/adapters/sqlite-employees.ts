import { eq } from 'drizzle-orm';
import type { Employee } from 'contract-approval-flow/domain';
import type { DatabaseClient } from 'database/client';
import { customerSegments, employees } from 'database/schema';

type Dependencies = {
	db: DatabaseClient['db'];
};

export type BossMoveEmployeeStore = {
	findById(employeeId: string): Promise<Employee | undefined>;
};

export function createSqliteEmployeeAdapter(dependencies: Dependencies): BossMoveEmployeeStore {
	return {
		async findById(employeeId) {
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
	};
}
