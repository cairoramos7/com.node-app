# Task App

A small task management API built as a hands-on exercise in Domain-Driven Design and Clean Architecture with NestJS. It's a learning project: the `Task` domain is intentionally simple (title + done), so the real content is the architecture itself — aggregate roots, value objects, repository ports, and the dependency rules that keep them decoupled from the framework.

## Architecture

Each feature lives in `src/modules/<name>/`, split into three layers:

```
domain/            # pure business logic — entities, value objects, repository ports
application/        # use cases — orchestration only, no business logic
infrastructure/      # Nest controllers, Prisma repositories, anything framework-specific
```

`src/shared/` holds the same split for code common to every module (the `Id` value object, domain exceptions, the global exception filter, the Prisma database wiring).

The domain depends only on its own domain and `shared/domain`. Application orchestrates domain ports (including ports from other modules when needed); infrastructure provides framework and persistence adapters. The current application layer uses Nest injection and exceptions. See `AGENTS.md` for the complete rules.

Full conventions for any agent or contributor working in this repo are in [`AGENTS.md`](./AGENTS.md). A detailed walkthrough of how the rules apply in practice, using the `Task` module as the reference, is in [`docs/TASK_MODULE_STRUCTURE.md`](./docs/TASK_MODULE_STRUCTURE.md). The [documentation index](./docs/README.md) distinguishes implemented modules from proposed exercises, and [`docs/PRISMA_INTEGRATION.md`](./docs/PRISMA_INTEGRATION.md) covers the database wiring in detail.

## Stack

- **NestJS** on **ESM**, built with the **rspack** builder (`nest-cli.json`) — plain webpack doesn't support ESM projects.
- **TypeScript** with `moduleResolution: "bundler"` and a single `@/*` → `src/*` path alias; no relative `../../../../` imports anywhere.
- **Prisma ORM 7** with **SQLite** (`@prisma/adapter-better-sqlite3`); domain entities remain independent of Prisma.
- **class-validator** for request DTOs, **temporal-polyfill** for the `DateVO` value object (Node doesn't ship `Temporal` natively yet).

## Project setup

```bash
pnpm install
```

## Database

The default SQLite file is `prisma7.db`. To initialize a new database and generate Prisma Client:

```bash
# Create the empty SQLite file if it does not exist
node -e "require('node:fs').closeSync(require('node:fs').openSync('prisma7.db', 'a'))"
pnpm db:migrate
pnpm db:generate
```

Set `PRISMA_DATABASE_URL` to a `file:` URL to select another database. The initial migration is in `prisma/migrations`; the old Prisma 8 database `app.db` is not imported. Prisma Client is generated into the ignored `src/generated/prisma` directory; do not edit it manually. Builds and tests regenerate it automatically.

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
- `POST /tag`, `GET /tag`, `GET /tag/:id`, `PATCH /tag/:id`, `DELETE /tag/:id`
- `POST /task/:id/tags/:tagId`, `DELETE /task/:id/tags/:tagId`, `GET /task/:id/tags`

A tag in use by a task cannot be deleted (`400`); a missing tag returns `404`. See [`docs/MODULE_TAG.md`](./docs/MODULE_TAG.md) for association and deletion rules.

Project, Task and Tag use Prisma 7 with SQLite. A project’s task limit is fixed at creation and enforced when tasks are created or moved.

## Tests and verification

Unit tests live next to their modules in `src/`. Integration tests are in `test/integration/`, and HTTP end-to-end tests are in `test/e2e/`; integration and end-to-end tests use isolated SQLite databases.

```bash
pnpm test           # unit and integration tests
pnpm test:e2e        # HTTP end-to-end tests
pnpm lint            # oxlint
npx tsc --noEmit -p . # typecheck — must pass clean after any change
```

## License

[MIT](./LICENSE)
