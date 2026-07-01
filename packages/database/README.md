# Database

Shared persistence package for the contract approval case study. It provides the SQLite client, Drizzle schema, migrations, and demo seed data used by the demo apps.

## Clean Architecture Role

This package is an outer technical detail. It does not implement application behavior; it provides persistence primitives that adapters in `salesfront` and `bossmove` use to satisfy ports from `contract-approval-flow`.

## Exports

```ts
import { createDatabaseClient, closeDatabaseClient } from 'database/client';
import { migrateDatabase } from 'database/migrate';
import { seedDemoData } from 'database/seeds';
import { contractDrafts } from 'database/schema';
```

Available export paths:

- `database`
- `database/client`
- `database/migrate`
- `database/schema`
- `database/seeds`

## Commands

Run commands from the workspace root.

```sh
pnpm --filter database test
pnpm --filter database lint
pnpm --filter database fmt
pnpm --filter database fmt:check
pnpm --filter database db:generate
```

`db:generate` runs `drizzle-kit generate` and writes migration files to `drizzle` according to `drizzle.config.ts`.

## Runtime Notes

Create a client with an explicit SQLite URL:

```ts
const client = createDatabaseClient({ url: '.demo.db' });
migrateDatabase(client);
seedDemoData(client);
```

Both demo apps call `migrateDatabase` during startup. `bossmove` also seeds demo data during startup; `salesfront` seeds demo data through its server hook.

## Key Files

- `src/client.ts`: creates and closes the `better-sqlite3` and Drizzle clients.
- `src/schema.ts`: shared database schema.
- `src/migrate.ts`: applies Drizzle migrations.
- `src/seeds.ts`: inserts demo customer segments, employees, and customers.
- `drizzle.config.ts`: Drizzle migration configuration.
