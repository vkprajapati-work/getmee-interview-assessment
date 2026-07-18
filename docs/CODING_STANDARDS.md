# Coding Standards

## 1. Naming Conventions

| Item                 | Convention                    | Example                                |
| -------------------- | ----------------------------- | -------------------------------------- |
| Folders              | `kebab-case`                  | `features/interview/`                  |
| React components     | `PascalCase.tsx`              | `QuestionCard.tsx`                     |
| Other frontend files | `kebab-case.ts`               | `use-interview.ts`, `interview-api.ts` |
| Backend files        | `<module>.<layer>.ts`         | `interviews.service.ts`                |
| Types/interfaces     | `PascalCase`                  | `InterviewAnswer`                      |
| Zod schemas          | `camelCase` + `Schema` suffix | `interviewSetupSchema`                 |

## 2. Folder Conventions

Group by feature (frontend) or module (backend) — never by file type (no top-level `components/`-for-everything or `controllers/`-for-everything at the app root). Shared code lives strictly below feature/module level. See [ARCHITECTURE.md](ARCHITECTURE.md) for the full tree.

## 3. TypeScript Rules

- `strict: true` always, on both apps. Never `any`; never `@ts-ignore`.
- Derive types from Zod schemas with `z.infer<typeof schema>` wherever a schema exists — don't hand-write a parallel interface.
- Prefer union literals over `enum` (e.g. `'relevance' | 'clarity' | 'structure' | 'communication'`).
- Explicit return types on every exported function.

## 4. React Best Practices

- Functional components only.
- Business logic lives in hooks, not inline in JSX.
- Props explicitly typed (no inferred `any` from destructuring).
- Components stay under ~150 lines — split when they grow past that.
- Composition over prop explosions (e.g. `<Card><CardHeader/><CardContent/></Card>`, not a dozen boolean props on one component).
- State as local as possible: URL params for pagination/filter/step, TanStack Query for server data, RHF for form state, component state only for pure UI concerns.

## 5. Backend Best Practices

- Routes hold no logic. Controllers never touch the database. Services never touch `req`/`res`/status codes. Models own schema and indexes.
- Every response uses the standard success/error envelope ([API_GUIDELINES.md](API_GUIDELINES.md)).
- All routes live under `/api/v1`.
- Config only via `config/env.ts` — never a raw `process.env.X` elsewhere.

## 6. Error Handling

- Throw an `AppError` subclass (`NotFoundError`, `ValidationError`, `ConflictError`, `AiProviderError`, etc.) from services — never a bare `AppError` (its default code is too generic to be useful to a client).
- All errors flow through the single `errorHandler` middleware via `asyncHandler` — no ad-hoc `try/catch` + manual `res.status().json()` in a controller.
- Never leak stack traces or internal error details in production responses.

## 7. Validation

- Validate `body`/`params`/`query` with Zod via `validateRequest()` before a controller runs.
- Validate AI provider output with Zod before persisting it; on invalid output, fall back to the mock provider's deterministic result rather than trusting a malformed shape into MongoDB.
- Validate `:id` route params as a valid ObjectId before they reach Mongoose (a malformed id should be a 400, not a 500 cast error).

## 8. Logging

- Backend: Winston only, structured (JSON) — the `no-console: error` lint rule enforces this.
- Log at `warn` for operational `AppError`s, `error` for anything unexpected/non-operational.
- Never log resume content, full answer text, or full assessment text at `info` level — log ids and metadata only (privacy).

## 9. Reusability — Rule of Three

Don't abstract on the first occurrence. Duplicate up to two times; the third time the same shape repeats (e.g., a schema/type needed in both apps), extract it — see the `new-shared-package` skill's gate.

## 10. Performance

- Paginate every list endpoint (default 10, max 100).
- `placeholderData: keepPreviousData` for paginated queries on the frontend.
- `.lean()` for read-only Mongoose queries; explicit indexes for every field queried directly (`userId`, `email`, `interviewId`, `status`).
- Memoize only for measured problems, not preemptively.

## 11. Accessibility

Semantic HTML first. Every input labelled, with validation errors announced via `aria-describedby`. Fully keyboard-operable with visible focus states. Loading/error/empty states use `role="status"`/`aria-live="polite"` so they're perceivable by screen readers, not just visually.

## 12. Git Commit Conventions

Conventional Commits: `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`. Scope with the app/module when useful, e.g. `feat(interviews): add idempotent answer save`.

## 13. File Organization

New files go exactly where [ARCHITECTURE.md](ARCHITECTURE.md) prescribes — never invent parallel structure. Before creating a file, check whether a similar one already exists to extend instead.

## 14. Import Ordering

1. External packages (`react`, `express`, `zod`, ...)
2. Path-aliased internal imports (`@/lib/...`, `@/features/...`)
3. Relative imports (`./`, `../`)
4. Type-only imports last within each group (`import type { ... }`)

## 15. Code Review Checklist

- [ ] Layer boundaries respected (no controller touching the DB, no route with logic in it, no cross-feature import on the frontend).
- [ ] No `any`, no `@ts-ignore`, explicit return types on exports.
- [ ] Every new endpoint validated (Zod) and documented in [API_GUIDELINES.md](API_GUIDELINES.md).
- [ ] Loading/error/empty states present for any new async UI.
- [ ] Tests added for new business logic (backend service) or new interactive component (frontend).
- [ ] No new dependency without a [TECH_STACK.md](TECH_STACK.md) rationale row in the same PR.
- [ ] Docs updated in the same PR if behavior changed.
