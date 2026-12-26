# Architecture

```text
src/
  config/     required environment, no fallbacks
  shared/     shared domain types and HTTP, mail and logging adapters
  modules/<name>/
    domain/           entities and repository ports
    application/      use cases
    infrastructure/   routes, schemas and Mongoose repositories
  app.ts      composition root
  server.ts   process lifecycle
```

- `domain` imports only its own module and `shared/domain`.
- `application` uses domain ports, including those of other modules, never infrastructure.
- `infrastructure` implements the ports; `app.ts` is the only place that wires them.

## Decisions

- **Sessions over JWT:** an opaque token in an `HttpOnly` cookie, stored hashed in MongoDB, so logout and password changes revoke access at once. Expired sessions are removed by a TTL index.
- **CSRF:** signed double submit, the token from `GET /api/auth/csrf` goes back in `x-csrf-token`.
- **Ownership:** every task query filters by its owner; someone else's task answers 404.
- **Soft delete:** `DELETE` sets `deletedAt`; `?trashed=with|only` reads deleted records.
- **Rate limit:** kept in memory, so it is per instance.
