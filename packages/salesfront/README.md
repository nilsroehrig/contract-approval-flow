# Salesfront

SvelteKit salesperson UI for the contract approval case study. Salespeople can log in, create contract drafts, edit them, submit them for approval, withdraw them, and rework drafts after supervisor feedback.

## Clean Architecture Role

`salesfront` is an outer adapter and delivery mechanism. It depends on `contract-approval-flow` for use cases and ports, and on `database` for SQLite persistence. Its server-side composition root wires SQLite adapters into the application use cases.

## Commands

Run commands from the workspace root.

```sh
pnpm --filter salesfront dev
pnpm --filter salesfront build
pnpm --filter salesfront preview
pnpm --filter salesfront check
pnpm --filter salesfront lint
pnpm --filter salesfront format
pnpm --filter salesfront test
pnpm --filter salesfront test:browser
```

Use `-- --open` with `dev` if you want Vite to open the app in a browser:

```sh
pnpm --filter salesfront dev -- --open
```

## Configuration

`SALESFRONT_DATABASE_URL` sets the SQLite database file. If it is not set, the app uses `.salesfront.db` in the package working directory.

The app migrates the database on startup and seeds demo data through `src/hooks.server.ts`.

## Key Files

- `src/routes/+page.svelte`: main salesperson UI.
- `src/routes/salesfront.remote.ts`: SvelteKit remote functions that call application ports.
- `src/lib/server/composition-root.ts`: database client, adapters, and use case wiring.
- `src/lib/adapters`: SQLite adapters for customers, employees, and contract drafts.
- `src/routes/contract-details.ts`: helpers for contract draft details.
- `src/routes/*.test.ts` and `src/routes/*.browser.test.ts`: route and browser tests.
