# AGENTS.md

Project rules for any AI agent working in this repository.

## Architecture

NestJS + DDD, organized by module under `src/modules/<name>/`:

```
domain/            # pure business logic
├── entity/
└── repository/     # abstract class, never an implementation
application/        # orchestration (use cases), no business logic
├── dto/
└── use-case/
infrastructure/      # Nest, HTTP, database, any framework
├── controller/
└── repository/      # concrete implementation of the domain's port
```

`src/shared/` follows the same split (`domain/` and `infrastructure/`) for code shared across all modules.

**Dependency rule (never violate):**

```
domain        → only shared/domain
application   → domain
infrastructure → domain + application + framework libs
```

Never the other way around. `domain` never imports `@nestjs/*`, Express, a database driver, or anything from another module.

Detailed documentation for the Task module (a reference for how all of this applies in practice) lives in `docs/TASK_MODULE_STRUCTURE.md`. Guides for other modules live in `docs/MODULE_*.md` (some, like `MODULE_PROJECT.md`, have already been implemented — the doc stands as a record of the design decision, not as "not built yet").

## Conventions

- **Files**: kebab-case (`create-task.use-case.ts`).
- **Imports**: always via the `@/...` alias (never `../../../../`), no extension (`@/shared/domain/value-object/id.vo`, not `.js`). Build runs through the Nest CLI with the `rspack` builder (`nest-cli.json`), `moduleResolution: "bundler"` in `tsconfig.json` — no longer `nodenext`. An import within the same directory (`./create-task.dto`) can stay relative, without an extension; any `../` must become an alias.
- **Entity**: private constructor, calls `validate()` in the constructor and again at the end of any state-mutating method (after applying the change, never before). Created via a static factory (`Entity.create(id, props)`).
- **Repository**: an `abstract class` in `domain/repository` — it is itself the Nest injection token, no `Symbol`/`@Inject`. Methods take and return the whole entity, never a DTO, never loose `id` + data.
- **DTO**: lives in `application/dto`, using `class-validator`. Never reaches the domain or the repository.
- **Domain exception**: extends `DomainException` (`shared/domain/exception/domain.exception.ts`), never a plain `Error` nor an `HttpException` — the domain doesn't know about HTTP. Translation to an HTTP status happens in the global `AllExceptionsFilter` (`shared/infrastructure/filter`).
- **Controller**: returns `entity.toJson()`, never the raw entity (it would leak value objects such as `Id`).
- **Arrow functions**: always a block body with `return`, never an implicit return.

## What to avoid

- Business logic in the controller or the use case — it belongs in the entity.
- A controller or use case calling another module's `infrastructure` directly.
- `domain` importing from `infrastructure`, from `application`, or from another module.
- Asking "how does product X do it" as a reference — use concrete, named options instead.

## Testing and verification

After any change: `npx tsc --noEmit -p .` must pass clean. Format with `npx prettier --write <touched files>` before considering it done.
