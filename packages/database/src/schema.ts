import { sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const employeeRoles = ['salesperson', 'sales supervisor'] as const;
export const contractDraftStatuses = [
	'draft',
	'submitted',
	'reviewed',
	'reworked',
	'signed-off'
] as const;

export type EmployeeRole = (typeof employeeRoles)[number];
export type ContractDraftStatus = (typeof contractDraftStatuses)[number];

export const customerSegments = sqliteTable('customer_segments', {
	id: text('id').primaryKey(),
	name: text('name').notNull()
});

export const employees = sqliteTable('employees', {
	id: text('id').primaryKey(),
	name: text('name').notNull(),
	role: text('role', { enum: employeeRoles }).notNull(),
	servedSegmentId: text('served_segment_id').references(() => customerSegments.id, {
		onDelete: 'restrict'
	})
});

export const customers = sqliteTable('customers', {
	id: text('id').primaryKey(),
	name: text('name').notNull(),
	segmentId: text('segment_id')
		.notNull()
		.references(() => customerSegments.id, { onDelete: 'restrict' })
});

export const contractDrafts = sqliteTable('contract_drafts', {
	id: text('id').primaryKey(),
	authorId: text('author_id')
		.notNull()
		.references(() => employees.id, { onDelete: 'restrict' }),
	customerId: text('customer_id')
		.notNull()
		.references(() => customers.id, { onDelete: 'restrict' }),
	details: text('details', { mode: 'json' }).notNull().$type<Record<string, unknown>>(),
	status: text('status', { enum: contractDraftStatuses }).notNull()
});

export const contracts = sqliteTable('contracts', {
	id: text('id').primaryKey(),
	authorId: text('author_id')
		.notNull()
		.references(() => employees.id, { onDelete: 'restrict' }),
	approverId: text('approver_id')
		.notNull()
		.references(() => employees.id, { onDelete: 'restrict' }),
	customerId: text('customer_id')
		.notNull()
		.references(() => customers.id, { onDelete: 'restrict' }),
	details: text('details', { mode: 'json' }).notNull().$type<Record<string, unknown>>()
});

export const schema = {
	customerSegments,
	employees,
	customers,
	contractDrafts,
	contracts
};

export type CustomerSegmentRow = typeof customerSegments.$inferSelect;
export type NewCustomerSegmentRow = typeof customerSegments.$inferInsert;
export type EmployeeRow = typeof employees.$inferSelect;
export type NewEmployeeRow = typeof employees.$inferInsert;
export type CustomerRow = typeof customers.$inferSelect;
export type NewCustomerRow = typeof customers.$inferInsert;
export type ContractDraftRow = typeof contractDrafts.$inferSelect;
export type NewContractDraftRow = typeof contractDrafts.$inferInsert;
export type ContractRow = typeof contracts.$inferSelect;
export type NewContractRow = typeof contracts.$inferInsert;
