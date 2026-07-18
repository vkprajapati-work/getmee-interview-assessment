# Architecture

> The structural rulebook. If code and this doc disagree, fix one of them in the same PR — never let them drift.

## System Diagram

```mermaid
flowchart LR
    Browser["Browser SPA\n(React + Vite)"] -->|"HTTPS, credentials: include"| API["Express API\n/api/v1"]
    API --> Mongo[("MongoDB")]
    API --> AI["AiProvider\n(Mock | Gemini)"]
    API -->|"resume bytes"| Storage[("Local file storage\nuploads/")]
```

The SPA never talks to MongoDB or the AI provider directly — everything goes through the versioned REST API.

## Monorepo Layout

```text
apps/
  backend/    Express API (see Backend Layers below)
  frontend/   React SPA (see Frontend Layers below)
docs/         This documentation set
.ai/          AI-assisted workflow docs
.claude/      Agents + skills for AI-assisted scaffolding
```

## Frontend — Feature-Based

```text
apps/frontend/src/
  app/                Router, providers, layouts, top-level error boundary
  components/ui/       Generic primitives (Button, Input, Card, Dialog, ...) — no feature imports
  components/common/   App-wide composed components (FormField, EmptyState, ErrorState, ...) — no feature imports
  config/              env, constants, route path table
  features/<feature>/  api/ components/ hooks/ schemas/ types/ index.ts — see below
  hooks/               Cross-feature generic hooks (debounce, pagination params, ...)
  lib/                 api-client, query-client, utils — no React
  types/               Shared cross-cutting types (API envelope shapes)
```

Each `features/<feature>/` folder:

```text
features/interview/
  api/            interview-api.ts (axios calls) + query-keys.ts (query key factory)
  components/     Presentational + container components, ≤ ~150 lines each
  hooks/           use-interview.ts etc. — wraps TanStack Query
  schemas/        Zod schemas + z.infer types (only if the feature has a form)
  types/          Feature-local types not derived from a schema
  index.ts        Barrel — exports ONLY the page component(s), hooks the router/layouts need, and public types
```

**Dependency rule:** `components/ui` and `components/common` never import from `features/`. `features/*` never deep-import another feature's internals — cross-feature reuse means promoting the shared piece to `components/common` or `hooks/`.

## Backend — Layered Modules

```text
apps/backend/src/
  bootstrap/     Wires security → parsers → request-logger → routes → error-handlers, in that order
  config/        env.ts (Zod-validated, only sanctioned way to read config), logger.ts
  database/      mongoose.ts (connect/disconnect)
  errors/        AppError hierarchy + error-mapper.ts (normalizes any thrown value)
  middlewares/   error-handler, not-found, request-logger, validateRequest, auth, require-role
  modules/<name>/  <name>.routes.ts → controller → service → repository → model.ts, + types/validation, + index.ts barrel
  routes/        createApiRouter() — mounts every module under /api/v1
  shared/        api-response.ts (envelope builders), errors.ts (re-export surface for module code)
  types/         express.d.ts (Request augmentation)
  utils/         asyncHandler and other cross-module helpers
```

| Layer        | Responsibility                                                  | Must never                            |
| ------------ | --------------------------------------------------------------- | ------------------------------------- |
| `routes`     | Wire middleware chain, no logic                                 | Contain business logic                |
| `controller` | Call service, shape the HTTP response via the standard envelope | Touch the database directly           |
| `service`    | Business logic, throws `AppError` subclasses                    | Touch `req`/`res`/status codes        |
| `repository` | Mongoose access only, `.lean()` for reads                       | Contain business logic                |
| `model`      | Schema, indexes, validation at the persistence layer            | Import from routes/controller/service |

## Auth Layer

`modules/users/` owns two collections: `User` (`email`, `passwordHash`, `role: 'candidate' | 'interviewer' | 'admin'`) and `RefreshToken` (`userId`, `tokenHash`, `expiresAt`, TTL-indexed) — a deliberate one-module-two-collections exception to "each module owns one collection," since a refresh token is purely an auth-session artifact of `User`, not an independent domain concept. It exposes two route files: `auth.routes.ts` — `POST /auth/register` (candidate self-service), `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout` — mounted publicly, before the global auth middleware; and `users.routes.ts` — `GET /users/me` (any authenticated role), `GET /users` / `POST /users` / `PATCH /users/:id` (admin only) — mounted after it.

Passwords are hashed with `bcryptjs`. On register/login/refresh, `modules/users/jwt.ts` signs a short-lived (`ACCESS_TOKEN_EXPIRES_IN`, default 15m) `jsonwebtoken` **access token** stored in an `httpOnly` `accessToken` cookie, and `modules/users/refresh-token.ts` generates a long-lived (`REFRESH_TOKEN_COOKIE_MAX_AGE`, default 30d), opaque, high-entropy **refresh token** — never a JWT, so it's directly revocable — stored in a separate `httpOnly` `refreshToken` cookie; only its SHA-256 hash is ever persisted. `middlewares/auth.ts` verifies the access token on every request except `/health` and the public `/auth/*` routes, attaching `req.user = { id, role, email }`; `middlewares/require-role.ts` gates routes to specific roles (e.g. `requireRole('admin')`).

`POST /auth/refresh` exchanges a valid refresh token for a brand-new access+refresh pair, **rotating** it: the presented token is deleted the moment it's looked up, valid or not, so each refresh token is single-use — a replayed (stolen-and-reused) token fails just like an unknown one. `POST /auth/logout` reads the refresh-token cookie and deletes that record too, so logout actually revokes server-side state rather than just clearing client cookies. The frontend's `lib/api-client.ts` calls `/auth/refresh` transparently and retries exactly once whenever any request comes back `401`, so the short access-token lifetime never surfaces as an extra login prompt during an active session. Full rationale and the role/permission table: [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) §8a.

## AI Provider Layer

`modules/ai/ai-provider.ts` defines the `AiProvider` interface (`extractResumeProfile`, `generateQuestions`, `generateAssessment`); `ai.schemas.ts` defines the Zod schemas (and inferred types) every provider must return. `mock-ai-provider.ts` (default, deterministic, zero dependencies) and `gemini-ai-provider.ts` (opt-in via `AI_PROVIDER=gemini`, calls the Gemini REST API directly via `fetch` — no SDK) both implement the interface. `get-ai-provider.ts` is the only place call sites should obtain a provider from: `getAiProvider()` returns the mock directly when `AI_PROVIDER=mock`, or wraps the real provider in `createFallbackProvider()` otherwise. That wrapper validates the real provider's output against the Zod schemas and catches any failure (network error, timeout, invalid shape), falling back to the mock provider's deterministic output instead of failing the request — this is what makes "deterministic fallback behaviour for provider failures" true rather than aspirational.

## Data Flow / Request Lifecycle

1. Request hits `bootstrap` middleware chain: `helmet → cors → compression → hpp → mongo-sanitize → rate-limit → body parsers → cookie-parser → request-logger`.
2. `createApiRouter()` mounts `/health` and the public `/auth/register` + `/auth/login` + `/auth/refresh` routes first, then `authMiddleware` (`middlewares/auth.ts`) once for every route mounted after it — it verifies the (short-lived) access-token JWT from the `accessToken` cookie and attaches `req.user`, throwing `UnauthorizedError` if missing/invalid/expired. On the frontend, a `401` here triggers exactly one silent `POST /auth/refresh` + retry before the caller ever sees the failure — see the Auth Layer section. Role-gated routes additionally chain `requireRole(...)`. Every module's `routes.ts` then chains `validateRequest(schema) → asyncHandler(controllerFn)`.
3. Controller calls the service, wraps the result in `createSuccessResponse`/`createPaginatedResponse`, sets the status code.
4. Any thrown error — an explicit `AppError`, a Zod error, a Mongoose error, or anything unexpected — is caught by `asyncHandler` and forwarded to the single `errorHandler` middleware, which normalizes it via `mapErrorToHttpResponse` and returns the standard error envelope.

## Dependency Rules (non-negotiable)

- Frontend: `features → components/{ui,common},hooks,lib,config`, never the reverse; no cross-feature imports.
- Backend: `routes → controller → service → repository → model`, strictly one direction; no layer skips the one below it.
- Config is read only through `config/env.ts` (backend) / `config/env.ts` (frontend, `import.meta.env`) — never a raw `process.env.X` or `import.meta.env.X` elsewhere.
- No new npm dependency without a rationale row added to [TECH_STACK.md](TECH_STACK.md) in the same PR.
- `packages/*` is created only by the `new-shared-package` skill, only once the same schema/type is duplicated across both apps for a third time (rule of three).
