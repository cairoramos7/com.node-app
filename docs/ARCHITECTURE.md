# Project Architecture

This project follows **DDD** and **Ports & Adapters (Hexagonal Architecture)**. It
is being evolved from a layer-first structure to a **module-first** structure:
find the business capability first, then the layer that belongs to it.

## Target module map

```text
src/
├── modules/
│   ├── auth/                         # Identity, credentials and authentication
│   │   ├── application/
│   │   │   ├── ports/                # Inbound use cases and outbound interfaces
│   │   │   └── use-cases/            # Register, login and whoami orchestration
│   │   ├── domain/                   # User entity and business rules
│   │   ├── infrastructure/           # Outbound adapters: Mongo, JWT and email
│   │   └── presentation/             # Inbound HTTP adapter: routes, controller, schemas
│   ├── task/                         # Task lifecycle
│   │   ├── application/
│   │   │   ├── ports/                # Task use cases and TaskRepository port
│   │   │   └── use-cases/            # Create, list, update and delete orchestration
│   │   ├── domain/                   # Task entity and business rules
│   │   ├── infrastructure/           # Outbound adapters: Mongoose model and repository
│   │   └── presentation/             # Inbound HTTP adapter: routes, controller, schemas
│   └── user/                         # Optional: user profile, if it grows beyond auth
│       ├── application/              # Ports and profile use cases
│       ├── domain/                   # Profile rules (not another User entity)
│       ├── infrastructure/           # Profile-specific adapters, if needed
│       └── presentation/             # Profile HTTP endpoints
├── shared/                           # Truly cross-module code only
│   ├── errors/
│   ├── container.ts                  # Composition root / dependency wiring
│   └── http/                         # Global error handler, rate limit, validation
├── infrastructure/                   # Application-wide technical concerns
│   ├── database/mongodb.ts
│   └── logger/
├── app.ts                            # Express setup and module route mounting
└── server.ts                          # Process startup and database connection
```

`presentation` is included inside each module on purpose. It is an **inbound
adapter**: it translates HTTP requests into input for an inbound application port.
`infrastructure` contains **outbound adapters**: it implements ports that the
application needs, such as persistence, email, password hashing, or token signing.
The application still has one Express app; modules do not each start a server.

## Dependency direction

```mermaid
flowchart LR
    HTTP[HTTP request] --> P[Inbound adapter: presentation]
    P --> IP[Inbound port: application use case]
    IP --> D[Domain]
    IP --> OP[Outbound port: application interface]
    OA[Outbound adapter: infrastructure] --> OP
    OA --> DB[(MongoDB / external service)]
```

The important rule is the dependency direction: `domain` knows neither Express,
Mongoose, JWT nor Nodemailer. `application` defines the ports it needs;
`presentation` and `infrastructure` depend on and implement those ports. The
dependency container in `app.ts` is the composition root that connects them.

## Boundaries for this project

| Module            | Owns                                                             | Does not own                      |
| ----------------- | ---------------------------------------------------------------- | --------------------------------- |
| `auth`            | Credentials, account registration, login, authenticated identity | Tasks                             |
| `task`            | Task state, tags, completion and `authorId`                      | The User entity or password rules |
| `user` (optional) | Profile-oriented operations                                      | Authentication and token issuance |

`Task.authorId` should remain a plain identifier. The task module must not import
the `User` entity just to check who owns a task. If it later needs account data,
ask for it through an explicit application-level contract instead.

For the current codebase, `auth` and `user` both use the same account data. Keep
the `user` module only as a learning boundary for profile endpoints, or merge its
use cases into `auth` initially to avoid splitting one small concept too early.

## First migration exercise

Move one module at a time while keeping behavior and tests unchanged:

1. Create `src/modules/task/{application,domain,infrastructure,presentation}`.
2. Move the task entity into `task/domain`.
3. Put `TaskRepository` in `task/application/ports/outbound`, then move task use
   cases into `task/application/use-cases` and make them depend on that port.
4. Move the Mongoose model and repository adapter into `task/infrastructure`.
5. Move the task controller, routes and schemas into `task/presentation`.
6. Update `src/app.ts` (the composition root) to use the new imports, then run
   `pnpm test` and `pnpm build`.
7. Repeat for `auth`; decide last whether profile operations deserve `user`.

Do not move global Express setup, logging, database connection, shared errors, or
the dependency container into every module. Duplication there makes the exercise
harder without improving the business boundaries.

## Roles inside a module

### 1. Presentation (inbound adapter)

Responsável por interagir com o mundo externo (HTTP, Sockets, CLI).

- **Controllers:** Translate input, call an inbound port, and format output.
- **Routes:** Mapeiam URLs para controllers.
- **DTOs:** Objetos de transferência de dados (muitas vezes implícitos nos schemas de validação).
- **Middlewares:** Tratamento transversal (Auth, Logging, Error Handling).

### 2. Application (ports and use cases)

Contains application orchestration. It defines inbound and outbound ports, invokes
domain behavior, and has no dependency on a concrete adapter.

- **Inbound ports:** Operations the module offers, such as `CreateTask`.
- **Outbound ports:** Interfaces it needs, such as `TaskRepository`.
- **Use cases:** Implement an inbound port, for example `CreateTaskUseCase`.

### 3. Domain (business rules)

The business core. It does not depend on adapters or frameworks.

- **Entities:** `User` and `Task` hold state and behavior.
- **Domain errors:** Business-specific failures.

### 4. Infrastructure (outbound adapters)

Concrete implementations of outbound application ports.

- **Repositories:** Mongoose/MongoDB adapters.
- **Services:** External email and token adapters.
- **Logger / database:** Application-wide technical setup.

## Padrões Adotados

- **Dependency Injection:** Container manual em `src/shared/container`.
- **Repository Pattern:** Abstração de acesso a dados.
- **Result Pattern (via Exceptions):** Uso de exceptions customizadas para fluxo de erros.
- **Value Objects:** (Futuro) Para encapsular validações de campos específicos.
