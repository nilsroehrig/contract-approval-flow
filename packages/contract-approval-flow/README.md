# Contract Approval Flow

Core domain and application package for the contract approval case study. This package contains the business concepts, application use cases, input ports, output ports, and application errors.

It is intentionally framework-free. UI, HTTP, SQLite, file system, and delivery concerns live in outer packages that depend on this package.

## Clean Architecture Role

`contract-approval-flow` is the inner application core. It defines what the system does and what it needs from the outside world through ports.

Adapters in `salesfront` and `bossmove` implement the output ports. Their composition roots wire those adapters into the use cases.

## Exports

```ts
import { isSalesperson } from 'contract-approval-flow/domain';
import { isResourceNotFoundError } from 'contract-approval-flow/errors';
import type { PortForApprovingContractDrafts } from 'contract-approval-flow/ports/in';
import type { PortForManagingContractDrafts } from 'contract-approval-flow/ports/out';
import { createDraftContractUseCase } from 'contract-approval-flow/use-cases';
```

Available export paths:

- `contract-approval-flow/domain`
- `contract-approval-flow/errors`
- `contract-approval-flow/ports/in`
- `contract-approval-flow/ports/out`
- `contract-approval-flow/use-cases`

## Commands

Run commands from the workspace root.

```sh
pnpm --filter contract-approval-flow test
pnpm --filter contract-approval-flow lint
pnpm --filter contract-approval-flow fmt
pnpm --filter contract-approval-flow fmt:check
```

## Key Files

- `src/application/domain`: domain types and rules.
- `src/application/use-cases`: application use case implementations and tests.
- `src/application/ports/in`: input ports exposed to callers.
- `src/application/ports/out`: output ports implemented by adapters.
- `src/application/errors`: application-level errors.
- `src/domain.ts`, `src/errors.ts`, `src/ports-in.ts`, `src/ports-out.ts`, `src/use-cases.ts`: public package entry points.
