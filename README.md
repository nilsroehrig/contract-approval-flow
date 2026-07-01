# Contract Approval Flow

Companion code for the talk _Clean Architecture for Web Developers_. The case study is a small contract management flow: salespeople draft contracts, supervisors approve or request rework, and approved contracts can be sent to customers.

The repository is a pnpm workspace that shows the same application split along Clean Architecture / Ports-and-Adapters boundaries.

## Packages

| Package | Role |
| --- | --- |
| `packages/contract-approval-flow` | Framework-free domain, application use cases, ports, and errors. |
| `packages/database` | Shared SQLite/Drizzle schema, migrations, client, and demo seed data. |
| `packages/salesfront` | SvelteKit salesperson UI for drafting and submitting contracts. |
| `packages/bossmove` | Express supervisor console/API for approvals and contract delivery. |

Dependencies point inward: the apps and adapters depend on `contract-approval-flow`; the core package does not depend on the UI, API, database driver, or frameworks.

## Requirements

- Node.js with ESM support
- pnpm `10.33.4`

Install dependencies from this directory:

```sh
pnpm install
```

## Common Commands

Run these from the workspace root.

```sh
pnpm test
pnpm lint
pnpm check
pnpm fmt
pnpm fmt:check
```

## Run the Demo Apps

Start the salesperson UI:

```sh
pnpm --filter salesfront dev
```

Start the supervisor console/API:

```sh
pnpm --filter bossmove dev
```

`salesfront` creates and migrates `.salesfront.db` by default. `bossmove` creates and migrates `.bossmove.db` by default and writes demo delivery output to `.bossmove-outbox` unless configured otherwise.

## Package Documentation

- [`contract-approval-flow`](./packages/contract-approval-flow/README.md)
- [`database`](./packages/database/README.md)
- [`salesfront`](./packages/salesfront/README.md)
- [`bossmove`](./packages/bossmove/README.md)
