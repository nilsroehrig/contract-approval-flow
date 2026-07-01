# BossMove

Express supervisor console/API for the contract approval case study. Supervisors can review submitted contract drafts, approve drafts by ID, and send approved contracts to customers. The package also includes a small browser dashboard for exercising success and error paths.

## Clean Architecture Role

`bossmove` is an outer adapter and delivery mechanism. It depends on `contract-approval-flow` for supervisor use cases and on `database` for SQLite persistence. Its composition root uses Awilix to wire adapters into the application core.

## Commands

Run commands from the workspace root.

```sh
pnpm --filter bossmove dev
pnpm --filter bossmove test
pnpm --filter bossmove lint
pnpm --filter bossmove fmt
pnpm --filter bossmove fmt:check
```

The development server listens on `http://localhost:5174` by default.

## Configuration

- `PORT`: HTTP port. Defaults to `5174`.
- `BOSSMOVE_DATABASE_URL`: SQLite database file. Defaults to `.bossmove.db` in the package working directory.
- `BOSSMOVE_OUTBOX_DIR`: directory for rendered demo delivery output. Defaults to `.bossmove-outbox`.
- `BOSSMOVE_DELIVERY_RECIPIENT`: recipient used by the demo delivery adapter. Defaults to `customer-demo@example.test`.

## Demo Routes

- `GET /`: browser dashboard for running demo scenarios.
- `POST /demo/reset`: resets demo contract draft data.
- `GET /demo/state`: returns signed demo contracts.
- `GET /contract-drafts/pending-approval`: lists submitted contract drafts waiting for supervisor approval.
- `POST /contract-drafts/:id/approval`: approves a submitted draft. Requires `x-bossmove-user-id`.
- `POST /contracts/:id/delivery`: sends an approved contract. Requires `x-bossmove-user-id`.

Use `x-bossmove-user-id: robin-manager` for supervisor requests in the demo.

The dashboard includes a pending approvals panel. Refresh it to load submitted drafts from the configured SQLite database, click a listed draft to copy its ID into the approval field, or paste a draft ID manually and approve it through the existing approval route.

## Key Files

- `src/server.ts`: HTTP server entry point.
- `src/app.ts`: Express app, routes, dashboard HTML, and error mapping.
- `src/composition-root.ts`: Awilix container, database client, adapters, and use case wiring.
- `src/adapters`: SQLite, PDF rendering, and disk-backed email delivery adapters.
- `src/*.test.ts` and `src/adapters/*.test.ts`: API and adapter tests.
