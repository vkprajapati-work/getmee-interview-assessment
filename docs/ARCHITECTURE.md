# Architecture

> The structural rulebook. If code and this doc disagree, fix one of them in the same PR — never let them drift.

## System Diagram

```mermaid
flowchart LR
    Browser["Browser SPA\n(React + Vite)"] -->|"HTTPS, credentials: include"| API["Express API\n/api/v1"]
    API --> Mongo[("MongoDB")]
    API --> AI["AiProvider\n(Mock | Anthropic)"]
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
  middlewares/   error-handler, not-found, request-logger, validateRequest, (session, once interviews exist)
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

## AI Provider Layer

`modules/ai/ai-provider.ts` defines the `AiProvider` interface (`extractResumeProfile`, `generateQuestions`, `generateAssessment`). `mock-ai-provider.ts` (default) and `anthropic-ai-provider.ts` (opt-in via `AI_PROVIDER=anthropic`) both implement it. Every service that calls a provider validates the returned shape with Zod before persisting it, and falls back to the mock provider's deterministic output if the real provider throws or returns something invalid — this is what makes "deterministic fallback behaviour for provider failures" true rather than aspirational.

## Data Flow / Request Lifecycle

1. Request hits `bootstrap` middleware chain: `helmet → cors → compression → hpp → mongo-sanitize → rate-limit → body parsers → cookie-parser → request-logger`.
2. Router dispatches to a module's `routes.ts`, which chains `validateRequest(schema) → asyncHandler(controllerFn)` (auth/session middleware inserted here once the `interviews` module scopes documents by `sessionId`).
3. Controller calls the service, wraps the result in `createSuccessResponse`/`createPaginatedResponse`, sets the status code.
4. Any thrown error — an explicit `AppError`, a Zod error, a Mongoose error, or anything unexpected — is caught by `asyncHandler` and forwarded to the single `errorHandler` middleware, which normalizes it via `mapErrorToHttpResponse` and returns the standard error envelope.

## Dependency Rules (non-negotiable)

- Frontend: `features → components/{ui,common},hooks,lib,config`, never the reverse; no cross-feature imports.
- Backend: `routes → controller → service → repository → model`, strictly one direction; no layer skips the one below it.
- Config is read only through `config/env.ts` (backend) / `config/env.ts` (frontend, `import.meta.env`) — never a raw `process.env.X` or `import.meta.env.X` elsewhere.
- No new npm dependency without a rationale row added to [TECH_STACK.md](TECH_STACK.md) in the same PR.
- `packages/*` is created only by the `new-shared-package` skill, only once the same schema/type is duplicated across both apps for a third time (rule of three).
