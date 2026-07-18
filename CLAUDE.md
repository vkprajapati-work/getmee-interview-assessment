# GetMee Interview Practice — Claude Code Project Memory

Full-stack AI interview practice app: resume upload → profile review → personalised 5-question mock interview → scored assessment. React 18 SPA + Express REST API + MongoDB, pnpm + Turborepo monorepo. Built for a GetMee-inspired senior fullstack take-home assessment ([requirement.pdf](requirement.pdf)).

**Current state:** project skeleton plus a working vertical slice, now with the cross-cutting auth/AI infrastructure other modules will depend on. `apps/backend` boots a real Express app with the full cross-cutting plumbing (Zod-validated env, Winston logging, the `AppError` hierarchy + central error handler, the standard success/error envelope, security middleware), the `users` module (`modules/users/`) — real accounts (`candidate`/`interviewer`/`admin`), `bcryptjs` password hashing, a two-token session (short-lived `jsonwebtoken` access token + long-lived opaque single-use revocable refresh token, both in `httpOnly` cookies, rotated on every `POST /auth/refresh` and revoked on logout), `middlewares/auth.ts` + `middlewares/require-role.ts` gating every route except `/health` and `/auth/register`+`/auth/login`+`/auth/refresh`, a `pnpm --filter backend seed` script that provisions one demo admin account — one domain module, `health` — `GET /api/v1/health` reports `status`, `uptimeSeconds`, and `mongoConnected` (real MongoDB connection state), with Supertest coverage — and the `ai` module (`modules/ai/`): the `AiProvider` interface, a deterministic `MockAiProvider` (default), a `GeminiAiProvider` (opt-in via `AI_PROVIDER=gemini`, calls the Gemini REST API directly via `fetch`), and `getAiProvider()`/`createFallbackProvider()` which fall back to the mock on any real-provider failure — all with unit + integration tests (55 passing). No `resumes`/`interviews`/`assessments` domain modules yet. `apps/frontend` boots a real Vite/React/Tailwind app with router/provider shell, `lib/api-client.ts` (axios + `ApiError` normalization, `withCredentials: true`, a response interceptor that transparently exchanges an expired access token via `/auth/refresh` and retries once before ever surfacing a `401`) and `types/api.ts` (envelope types) wired up; `features/health` — a live status badge (ok / degraded / unreachable) in the header — and `features/auth` — register/login/logout, `useCurrentUser`, role-gate-ready `ProtectedRoute`, a restyled split-card login/register UI (forest-green theme via the single `primary` Tailwind token, chrome-free `AuthLayout`) — are both built, with RTL tests. No `resume`/`interview`/`assessment` features yet. The full `docs/`/`.ai/`/`.claude/` guidance suite below describes the _target_ design the remaining modules/features will be built against — `health` is the reference example proving the pattern works end to end (backend module → frontend feature → tests → docs), not the final shape of the product.

## Project overview & business goals

A candidate registers, uploads a resume, picks a target role, answers five AI-personalised interview questions one at a time (with autosave), and gets a scored assessment (overall + relevance/clarity/structure/communication) with strengths, improvement areas, and one improved-answer example, plus a history of past assessments. Interviewers can review any candidate's assessments, annotate/adjust scores, and curate question templates; admins additionally manage users/roles and view system-wide analytics — see the role-based auth decision below. Source requirements: [requirement.pdf](requirement.pdf); full breakdown: [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md).

## Tech stack

- **Frontend:** React 18, TypeScript, Vite, React Router v6, TanStack Query v5, Axios, Tailwind CSS, hand-rolled shadcn/ui-style kit (CVA), React Hook Form, Zod
- **Backend:** Node.js (≥ 20), Express, TypeScript (strict, NodeNext ESM), MongoDB, Mongoose, Zod, Multer
- **AI provider:** swappable behind an `AiProvider` interface — `MockAiProvider` (default, deterministic, no API key) and `GeminiAiProvider` (opt-in, `AI_PROVIDER=gemini`, plain REST via `fetch`, no SDK)
- **Testing:** Jest + Supertest (backend), Jest + React Testing Library (frontend)
- **Tooling:** pnpm workspaces, Turborepo, Prettier, ESLint (flat config per app)

Rationale for every choice: [docs/TECH_STACK.md](docs/TECH_STACK.md).

## Repository structure

```text
apps/frontend    React SPA — feature-based: src/features/<feature>/{api,components,hooks,schemas,types,index.ts}
apps/backend     Express API — domain modules: src/modules/<module>/ layered routes → controller → service → model
docs/            Living documentation (canonical; keep in sync with code in the same PR)
.ai/             AI guidance: workflow, reusable prompts, Definition of Done
.claude/skills/  Project skills (see below)
```

Full trees and dependency rules: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Architecture essentials

- **Frontend — feature-based:** each feature owns its api/components/hooks/schemas/types and exports only through `index.ts`. Shared code (`components/ui`, `components/common`, `hooks/`, `lib/`) never imports from features; features never deep-import other features.
- **Backend — layered modules:** routes hold no logic; controllers never touch the DB; services never touch `req`/`res`/status codes; models own schema and indexes. Every response uses the standard success/error envelope from [docs/API_GUIDELINES.md](docs/API_GUIDELINES.md); all routes live under `/api/v1`.
- **Role-based auth:** real accounts (`candidate` / `interviewer` / `admin`), a short-lived JWT access token + a long-lived rotating/revocable refresh token, both in `httpOnly` cookies, `middlewares/auth.ts` + `middlewares/require-role.ts`. Candidates see only their own data; interviewers/admins can review across candidates. The frontend silently refreshes on a `401` rather than logging the user out. Extends beyond `requirement.pdf`'s literal ask at the product owner's direction — [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md) §8a.

## Standards (digests — canonical versions linked)

- **Coding** ([docs/CODING_STANDARDS.md](docs/CODING_STANDARDS.md)): folders `kebab-case`, components `PascalCase.tsx`, other files `kebab-case.ts`, backend files `<module>.<layer>.ts`; Conventional Commits; import ordering external → `@/` alias → relative → types; tests co-located.
- **TypeScript:** `strict: true` always; **never `any`**, no `@ts-ignore`; derive types from Zod schemas (`z.infer`); union literals over enums; explicit return types on exported functions.
- **React:** functional components only; business logic in hooks, not JSX; props explicitly typed; components ≤ ~150 lines; composition over prop explosions; state as local as possible; step/question position in the URL.
- **Express:** validate `body`/`query`/`params` with Zod before controllers run; `asyncHandler` on every route; throw an `AppError` subclass (never a bare `AppError`) from services; config only via the validated env module — never `process.env` elsewhere.

## Performance expectations

Paginate every list endpoint (default 10, max 100). `placeholderData: keepPreviousData` for paginated queries. `.lean()` for read-only Mongoose queries; explicit indexes for every queried field (`userId`, `email`, `interviewId`, `status`). Memoize only for measured problems.

## Accessibility requirements

Semantic HTML first; every input labelled with errors announced via `aria-describedby`; keyboard-operable with visible focus; loading/error/empty states perceivable (`role="status"`, `aria-live="polite"`).

## Security considerations

- Validate and sanitize **all** input at the boundary (Zod); resume MIME type checked by content, not filename or client-supplied `Content-Type`.
- Never commit secrets or `.env` files; document variables in `.env.example`; env is read only through the validated config module.
- Never leak stack traces or internal error details in production responses.
- Rate-limit globally, with tighter limits planned for AI-invoking endpoints once built.
- Validate AI provider output before persisting it; deterministic mock fallback on provider failure.
- No `dangerouslySetInnerHTML`; treat all rendered user content (resume text, AI output) as untrusted.

## File organization & dependency management

- New files go exactly where [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) prescribes — never invent parallel structure.
- **No new dependency without justification** recorded in [docs/TECH_STACK.md](docs/TECH_STACK.md) in the same PR.

## Development philosophy

- **Feature-oriented:** new work starts as a feature/domain module, not scattered files.
- **Schemas first:** Zod schemas define data shapes; types derive from them.
- **KISS + rule of three:** the simplest design that satisfies the docs; abstract on the third occurrence, never the first.
- **Reuse before build:** search for existing components/hooks/utilities before writing new ones.
- **Production-ready by default:** validated inputs, handled errors, all three UI states, accessible markup — in the first implementation.
- **Docs are law:** if code must diverge from `docs/`, the doc is updated in the same PR.

## Definition of Done

A task is done only when every item in [.ai/CHECKLIST.md](.ai/CHECKLIST.md) passes. Run the `/verify` skill; report results honestly.

## How Claude should work in this repo

Full workflow: [.ai/AI_WORKFLOW.md](.ai/AI_WORKFLOW.md). Mandatory rules: [docs/PROJECT_RULES.md](docs/PROJECT_RULES.md).

- **Before any change — review first:** read the relevant guideline doc, then the existing code you're touching; search for existing components/hooks/utilities/types to reuse before writing anything new.
- **Feature implementation:** use `/new-frontend-feature` or `/new-backend-module`; schemas first, then data layer, then UI/controllers; states (loading/error/empty) are part of the feature, not a follow-up; tests accompany the code.
- **Refactoring:** state the impact and affected call sites before changing code; keep behavior identical (or say explicitly what changes); never mix refactors with feature changes in one commit.
- **When docs and code disagree:** update the doc in the same PR or don't make the change.

## Project skills

- `/new-frontend-feature` — scaffold a feature module in `apps/frontend`
- `/new-backend-module` — scaffold a domain module in `apps/backend`
- `/new-shared-package` — extract `packages/shared` (only when the trigger in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) §9 is met)
- `/verify` — run the repo's quality gates after changes

## Project agents (`.claude/agents/`)

- `frontend-engineer` — delegate any `apps/frontend` implementation work to it; its system prompt carries the full frontend rulebook and API contract.
- `ui-reviewer` — delegate review of any frontend change to it before committing; it audits against the docs and reports severity-ordered findings with file:line refs.

## Commands (repo root)

| Command                             | Purpose                                           |
| ----------------------------------- | ------------------------------------------------- |
| `pnpm dev` / `pnpm build`           | Run / build all apps via Turborepo                |
| `pnpm lint` / `pnpm typecheck`      | Lint / type-check all apps                        |
| `pnpm format` / `pnpm format:check` | Format / verify formatting (Prettier, repo-wide)  |
| `pnpm --filter <app> <script>`      | Run a script for one app (`frontend` / `backend`) |
