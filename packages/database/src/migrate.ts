import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import type { DatabaseClient } from './client';

export function migrateDatabase(client: DatabaseClient): void {
	migrate(client.db, { migrationsFolder: fileURLToPath(new URL('../drizzle', import.meta.url)) });
}
