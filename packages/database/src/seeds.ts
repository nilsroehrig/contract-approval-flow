import type { DatabaseClient } from './client';
import {
	customerSegments,
	customers,
	employees,
	type NewCustomerRow,
	type NewCustomerSegmentRow,
	type NewEmployeeRow
} from './schema';

export const demoCustomerSegments = [
	{ id: 'enterprise', name: 'Enterprise' },
	{ id: 'mid-market', name: 'Mid-market' },
	{ id: 'public-sector', name: 'Public sector' }
] satisfies NewCustomerSegmentRow[];

export const demoEmployees = [
	{ id: 'maya-seller', name: 'Maya Schneider', role: 'salesperson', servedSegmentId: 'enterprise' },
	{ id: 'jonas-seller', name: 'Jonas Becker', role: 'salesperson', servedSegmentId: 'mid-market' },
	{ id: 'robin-manager', name: 'Robin Keller', role: 'sales supervisor', servedSegmentId: null }
] satisfies NewEmployeeRow[];

export const demoCustomers = [
	{ id: 'customer-1', name: 'Acme GmbH', segmentId: 'enterprise' },
	{ id: 'customer-2', name: 'Globex AG', segmentId: 'mid-market' },
	{ id: 'customer-3', name: 'Initech GmbH', segmentId: 'public-sector' }
] satisfies NewCustomerRow[];

export function seedDemoData(client: DatabaseClient): void {
	client.db.insert(customerSegments).values(demoCustomerSegments).onConflictDoNothing().run();
	client.db.insert(employees).values(demoEmployees).onConflictDoNothing().run();
	client.db.insert(customers).values(demoCustomers).onConflictDoNothing().run();
}
