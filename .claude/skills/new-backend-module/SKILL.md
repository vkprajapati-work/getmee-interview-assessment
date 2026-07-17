---
name: new-backend-module
description: Scaffold a domain module under apps/backend/src/modules/<module>. Use for any new backend REST resource (e.g. resumes, interviews, assessments).
---

# New Backend Module

Scaffolds a domain module under `apps/backend/src/modules/<module>/` with the fixed layered file set. See [docs/ARCHITECTURE.md](../../../docs/ARCHITECTURE.md) for the full layering rationale and [docs/API_GUIDELINES.md](../../../docs/API_GUIDELINES.md) for the envelope/error contract.

## Steps

1. **Preconditions** — confirm the module doesn't already exist; confirm the collection/endpoints aren't better added to an existing module instead of a new one.
2. **Validation-first** — write `<module>.validation.ts`: Zod schemas for every request shape (`body`/`params`/`query`), including ObjectId validation for any `:id` param and pagination bounds (`page` ≥ 1, `1 ≤ limit ≤ 100`) for list endpoints.
3. **Model** — `<module>.model.ts`: Mongoose schema with `{ timestamps: true }`, explicit indexes for every field you'll query on (always include `sessionId` if the document is session-scoped — see [docs/PROJECT_CONTEXT.md](../../../docs/PROJECT_CONTEXT.md) §8a), a `toJSON` transform that maps `_id` → `id`.
4. **Types** — `<module>.types.ts`: DTOs derived from Zod schemas via `z.infer` plus any repository-internal types.
5. **Repository** — `<module>.repository.ts`: Mongoose access only, `.lean()` for reads, `{ new: true, runValidators: true }` on updates. No business logic.
6. **Service** — `<module>.service.ts`: a class, repository constructor-injected with a default instance (`constructor(private readonly repo = new XRepository())`) so tests can inject a mock. Throws `AppError` subclasses from [`shared/errors.ts`](../../../apps/backend/src/shared/errors.ts) — never a bare `AppError`. Never touches `req`/`res`.
7. **Controller** — `<module>.controller.ts`: thin — calls the service, wraps the result in `createSuccessResponse`/`createPaginatedResponse`, sets the status code. No logic.
8. **Routes** — `<module>.routes.ts`: plural noun path, chain `validateRequest(schema) → asyncHandler(controllerFn)` per route; mount under `/api/v1` via `routes/index.ts`. `PATCH` for partial updates, never `PUT`. If this route creates a resource (`POST` that isn't upsert-shaped), support the optional `Idempotency-Key` header per [docs/PROJECT_CONTEXT.md](../../../docs/PROJECT_CONTEXT.md) §8b / [docs/API_GUIDELINES.md](../../../docs/API_GUIDELINES.md) — a `POST` that upserts by a natural key (like `answers`) doesn't need this, since it's already idempotent by shape.
9. **Barrel** — `index.ts` re-exports only the router (and any type the module needs to expose to another module, kept minimal).
10. **Tests** — co-located: a service unit test (repository mocked) covering the happy path + at least one `AppError` case, and a Supertest route test covering the happy path, a 400 (validation), and a 404.
11. Run `/verify`.

## Hard rules

- Absolute layer boundaries — no skipping a layer, no logic leaking into routes or controllers.
- Standard envelopes only — never a custom response shape.
- Config only from `config/env.ts` — never raw `process.env`.
- No new dependency without a [docs/TECH_STACK.md](../../../docs/TECH_STACK.md) rationale row in the same PR.
- If the module needs the AI provider, call it through the `AiProvider` interface in `modules/ai/`, never a specific provider SDK directly — and validate its output with Zod before persisting.
