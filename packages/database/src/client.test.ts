import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { closeDatabaseClient, createDatabaseClient } from './client';
import { migrateDatabase } from './migrate';

describe('database client', () => {
	it('creates a SQLite database and applies migrations', async () => {
		const directory = await mkdtemp(join(tmpdir(), 'salesfront-db-'));
		const path = join(directory, 'test.sqlite');

		try {
			const client = createDatabaseClient({ url: path });
			migrateDatabase(client);

			const tables = client.db
				.select({ name: sql<string>`name` })
				.from(sql`sqlite_master`)
				.where(sql`type = 'table'`)
				.all()
				.map((table) => table.name);

			expect(tables).toContain('employees');
			expect(tables).toContain('customers');
			expect(tables).toContain('contract_drafts');

			closeDatabaseClient(client);
		} finally {
			await rm(directory, { recursive: true, force: true });
		}
	});
});
