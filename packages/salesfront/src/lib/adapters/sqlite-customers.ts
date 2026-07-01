import { eq } from 'drizzle-orm';
import type { Customer } from 'contract-approval-flow/domain';
import type { DatabaseClient } from 'database/client';
import {
	customerSegments,
	customers,
	type CustomerRow,
	type CustomerSegmentRow
} from 'database/schema';

export type SalesfrontCustomerStore = {
	findById(customerId: string): Promise<Customer | undefined>;
	list(): Promise<Customer[]>;
	listBySegment(segmentId: string): Promise<Customer[]>;
};

type Dependencies = {
	db: DatabaseClient['db'];
};

export function createSqliteCustomerAdapter(dependencies: Dependencies): SalesfrontCustomerStore {
	return {
		async findById(customerId) {
			const row = dependencies.db
				.select({ customer: customers, segment: customerSegments })
				.from(customers)
				.innerJoin(customerSegments, eq(customers.segmentId, customerSegments.id))
				.where(eq(customers.id, customerId))
				.get();
			return row ? mapCustomer(row) : undefined;
		},

		async list() {
			return dependencies.db
				.select({ customer: customers, segment: customerSegments })
				.from(customers)
				.innerJoin(customerSegments, eq(customers.segmentId, customerSegments.id))
				.all()
				.map(mapCustomer);
		},

		async listBySegment(segmentId) {
			return dependencies.db
				.select({ customer: customers, segment: customerSegments })
				.from(customers)
				.innerJoin(customerSegments, eq(customers.segmentId, customerSegments.id))
				.where(eq(customers.segmentId, segmentId))
				.all()
				.map(mapCustomer);
		}
	};
}

function mapCustomer(row: { customer: CustomerRow; segment: CustomerSegmentRow }): Customer {
	return {
		id: row.customer.id,
		name: row.customer.name,
		segment: {
			id: row.segment.id,
			name: row.segment.name
		}
	};
}
