import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { schema } from './schema';

export type DatabaseClientOptions = {
	url: string;
};

export type DatabaseClient = {
	sqlite: Database.Database;
	db: ReturnType<typeof drizzle<typeof schema>>;
};

export function createDatabaseClient(options: DatabaseClientOptions): DatabaseClient {
	const sqlite = new Database(options.url);
	sqlite.pragma('foreign_keys = ON');

	return {
		sqlite,
		db: drizzle(sqlite, { schema })
	};
}

export function closeDatabaseClient(client: DatabaseClient): void {
	client.sqlite.close();
}
