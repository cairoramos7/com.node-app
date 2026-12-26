# com.node-app

[![CI](https://github.com/cairoramos7/com.node-app/actions/workflows/ci.yml/badge.svg)](https://github.com/cairoramos7/com.node-app/actions/workflows/ci.yml)

REST API for accounts and tasks built with **Express 5, TypeScript and MongoDB**, organised in DDD modules with ports and adapters.

- Revocable cookie sessions, CSRF protection, rate limiting and bcrypt
- Per-user data isolation, pagination and soft delete
- One response and error contract for every route
- OpenAPI docs, health check and structured JSON logs
- Integration tests against a real MongoDB, CI and Docker

## Run with Docker

```bash
CSRF_SECRET=$(openssl rand -hex 32) docker compose up --build
```

API docs at <http://localhost:3000/api-docs>, outgoing e-mail at <http://localhost:8025>.

## Run locally

Requires Node 24, pnpm and a MongoDB.

```bash
cp .env.example .env   # fill in CSRF_SECRET
pnpm install
pnpm dev
```

## API

| Method and route                   | Purpose                  |
| ---------------------------------- | ------------------------ |
| `GET /api/health`                  | Service and database     |
| `GET /api/auth/csrf`               | CSRF token               |
| `POST /api/auth/register`          | Create an account        |
| `POST /api/auth/login`             | Start a session          |
| `GET /api/auth/me`                 | Current user             |
| `POST /api/auth/logout`            | End the session          |
| `PATCH /api/users/me`              | Rename                   |
| `POST /api/users/me/email`         | Request an e-mail change |
| `POST /api/users/me/email/confirm` | Confirm it               |
| `POST /api/users/me/password`      | Change the password      |
| `POST/GET /api/tasks`              | Create, list             |
| `GET/PATCH/DELETE /api/tasks/:id`  | Read, update, delete     |

Writes send the `x-csrf-token` header. Success bodies are `{ "data": ... }` (lists add `meta`), failures are `{ "error": { "type", "code", "message" } }`, and validation errors add `details`.

## Checks

```bash
pnpm lint && pnpm format:check && pnpm typecheck && pnpm test
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the layout and the decisions.
