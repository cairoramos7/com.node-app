# Task App

A small task management API built as a hands-on exercise in Domain-Driven Design and Clean Architecture with NestJS. It's a learning project: the `Task` domain is intentionally simple (title + done), so the real content is the architecture itself — aggregate roots, value objects, repository ports, and the dependency rules that keep them decoupled from the framework.

## Architecture

Each feature lives in `src/modules/<name>/`, split into three layers:

```
domain/            # pure business logic — entities, value objects, repository ports
application/        # use cases — orchestration only, no business logic
infrastructure/      # Nest controllers, Prisma repositories, anything framework-specific
```

`src/shared/` holds the same split for code common to every module (the `Id` value object, domain exceptions, the global exception filter, the Prisma client wiring).

The dependency rule: `domain` only ever imports from `shared/domain`; `application` imports `domain`; `infrastructure` imports both plus whatever framework it needs. Never the other way around.

Full conventions for any agent or contributor working in this repo are in [`AGENTS.md`](./AGENTS.md). A detailed walkthrough of how the rules apply in practice, using the `Task` module as the reference, is in [`docs/TASK_MODULE_STRUCTURE.md`](./docs/TASK_MODULE_STRUCTURE.md). Guides for other modules (some implemented, some still exercises) are in `docs/MODULE_*.md`, and [`docs/PRISMA_INTEGRATION.md`](./docs/PRISMA_INTEGRATION.md) covers the Prisma wiring in detail.

## Stack

- **NestJS** on **ESM**, built with the **rspack** builder (`nest-cli.json`) — plain webpack doesn't support ESM projects.
- **TypeScript** with `moduleResolution: "bundler"` and a single `@/*` → `src/*` path alias; no relative `../../../../` imports anywhere.
- **Prisma 8** ("Prisma Developer Platform") against **SQLite**, using its contract-based API (`src/prisma/contract.prisma` → `db.orm.<Model>`), not the classic `schema.prisma` + `@prisma/client`.
- **class-validator** for request DTOs, **temporal-polyfill** for the `DateVO` value object (Node doesn't ship `Temporal` natively yet).

## Project setup

```bash
pnpm install
```

## Database

The SQLite database file is created from the Prisma contract — no server, no connection string needed:

```bash
npx prisma db init
```

This creates `src/prisma/app.db` matching `src/prisma/contract.prisma`. If you change the contract, re-run:

```bash
npx prisma contract emit
```

to regenerate `contract.json`/`contract.d.ts` (never edit those two by hand).

## Run

```bash
# development (watch mode)
pnpm start:dev

# production build + run
pnpm build
pnpm start:prod
```

## API

- `POST /task`, `GET /task`, `GET /task/:id`, `PATCH /task/:id`, `DELETE /task/:id`
- `POST /project`, `GET /project`, `GET /project/:id`, `PATCH /project/:id`, `DELETE /project/:id`

## Tests and verification

```bash
pnpm test           # unit tests
pnpm test:e2e        # e2e tests
pnpm lint            # oxlint
npx tsc --noEmit -p . # typecheck — must pass clean after any change
```

## License

[MIT](./LICENSE)
