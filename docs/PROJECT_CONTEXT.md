# Project Context

> The single source of truth for what this app is and why. Read this before touching any code.

## 1. Project Overview

GetMee Interview Practice is a React SPA + Express/MongoDB REST API that lets a candidate upload a resume, get it turned into a structured profile, complete a short AI-personalised mock interview, and receive a scored assessment with actionable feedback. Source requirements: [requirement.pdf](../requirement.pdf) (a GetMee-inspired senior fullstack take-home assessment).

## 2. Business Requirements

- A candidate creates a lightweight account and can go from "I have a resume" to "I have interview feedback" in one sitting.
- Three roles share the system with different scopes: **candidate** (practises interviews, sees only their own history), **interviewer** (reviews any candidate's assessments, can annotate/adjust scores, curates question templates), **admin** (everything an interviewer can do, plus user/role management and system-wide analytics). See §8a.
- The AI layer (resume parsing, question generation, scoring) must be swappable — a real provider today, a different one tomorrow, and a documented mock fallback whenever a provider is unavailable or unconfigured.
- Every step of the flow must be resilient: refreshing the page, losing network for a moment, or double-clicking "submit" must never corrupt or duplicate a session.

## 3. Functional Requirements

| ID    | Requirement                                                                                                                                                                        |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-1  | Upload a resume (PDF or DOCX) with file-type and file-size validation.                                                                                                             |
| FR-2  | Extract (or simulate extraction of) skills, experience, and a short candidate summary from the resume.                                                                             |
| FR-3  | Let the candidate review and edit the extracted profile before starting an interview.                                                                                              |
| FR-4  | Select a target role and seniority, optionally paste a job description.                                                                                                            |
| FR-5  | Generate five interview questions personalised to the resume and target role, via a swappable AI provider interface.                                                               |
| FR-6  | Run a one-question-at-a-time practice session with visible progress and clear navigation.                                                                                          |
| FR-7  | Autosave each answer and let an interrupted session resume after a refresh.                                                                                                        |
| FR-8  | On completion, generate an overall score plus category scores (relevance, clarity, structure, communication), strengths, improvement areas, and one example of an improved answer. |
| FR-9  | Persist the completed assessment and list past assessments on a simple history screen.                                                                                             |
| FR-10 | Candidates self-register (email/password); interviewer/admin accounts are provisioned by an admin. All three roles log in via the same endpoint.                                   |
| FR-11 | Interviewers can view any candidate's completed assessments, and can annotate or adjust an assessment's scores.                                                                    |
| FR-12 | Interviewers can create/edit interview question templates keyed by target role + seniority.                                                                                        |
| FR-13 | Admins can create/deactivate user accounts and assign roles.                                                                                                                       |
| FR-14 | Admins can view system-wide analytics (e.g. completion rates, average scores across candidates).                                                                                   |

FR-10 through FR-14 extend beyond `requirement.pdf`'s literal ask (which only asked to "address authentication assumptions") — added at the product owner's direction; full rationale in §8a.

## 4. Non-Functional Requirements

- **Type safety:** TypeScript `strict: true` everywhere; no `any`.
- **Reliability:** answer saves are idempotent by construction (upsert keyed by interview+question); completing a session twice must not create two assessments; AI provider failures fall back to a deterministic result rather than failing the request.
- **Security & privacy:** resumes and answers are sensitive — validate every upload by content, not filename; never leak stack traces in production; rate-limit AI-invoking endpoints.
- **Performance:** paginate the history list; cache list queries client-side (`keepPreviousData`).
- **Accessibility:** every form field labelled, every async state (loading/error/empty) perceivable, keyboard-operable end to end.
- **Maintainability:** layered backend, feature-based frontend, docs kept in sync with code in the same PR.
- **Testability:** the AI provider is injectable, so tests never depend on a real AI call.
- **Browser support:** modern evergreen browsers only.

## 5. Repository Structure

```text
apps/frontend    React SPA — feature-based: src/features/<feature>/{api,components,hooks,schemas,types,index.ts}
apps/backend     Express API — domain modules: src/modules/<module>/ layered routes → controller → service → model
docs/            Living documentation (canonical; keep in sync with code in the same PR)
.ai/             AI guidance: workflow, reusable prompts, Definition of Done
.claude/agents/  Persona-scoped implementer/reviewer agents
.claude/skills/  Scaffolding + verification skills
```

`packages/*` is deliberately not created until the `new-shared-package` skill's rule-of-three trigger is met.

## 6. Frontend Architecture (summary)

Feature-based organisation under `src/features/`; server state lives in TanStack Query, form state in React Hook Form + Zod, everything else as local component state or URL params. Tailwind + a small hand-rolled `components/ui` kit (CVA + `cn()`). Full detail: [ARCHITECTURE.md](ARCHITECTURE.md), [COMPONENT_GUIDELINES.md](COMPONENT_GUIDELINES.md).

## 7. Backend Architecture (summary)

Layered modules under `src/modules/`: `routes → controller → service → repository → model`, each module owning one collection. Zod validates every request at the boundary; Mongoose owns schema/indexes. Full detail: [ARCHITECTURE.md](ARCHITECTURE.md), [API_GUIDELINES.md](API_GUIDELINES.md).

## 8. Feature List

**MVP (build this):** candidate/interviewer/admin auth (register, login, role-scoped access — see §8a); resume upload + extraction + profile edit; interview setup + question generation; one-question-at-a-time practice with autosave; completion + scored assessment; assessment history list; interviewer review/annotation + question templates; admin user management + analytics; health endpoint.

**Nice to have (not required for v1):** voice/speech-to-text answers, password reset/email verification/OAuth login, deployed demo URL.

## 8a. Architecture Decision — Role-Based Auth (Candidate / Interviewer / Admin)

**Context:** `requirement.pdf` itself asks only to "address... authentication assumptions," not to build a login system — the original decision here (superseded below) was an anonymous `httpOnly sessionId` cookie with no accounts at all. The product owner has since directed this to be extended to real accounts with three roles (candidate/interviewer/admin), so this section documents the superseding decision. This is a deliberate, direction-driven scope increase beyond the take-home's literal ask, not scope creep — noted so a reviewer can see it was a conscious choice.

**Resolved:** real accounts (`email` + bcrypt-hashed password) with a two-token session: a short-lived (`ACCESS_TOKEN_EXPIRES_IN`, default 15m) JWT **access token** issued on login/register/refresh, stored in an `httpOnly`, `SameSite=Lax` cookie (`ACCESS_TOKEN_COOKIE_NAME`, default `accessToken`); and a long-lived (`REFRESH_TOKEN_COOKIE_MAX_AGE`, default 30d) opaque, single-use, revocable **refresh token** — a high-entropy random value, not a JWT, so it can actually be invalidated — stored in its own `httpOnly` cookie (`REFRESH_TOKEN_COOKIE_NAME`, default `refreshToken`) with only its hash persisted in a `RefreshToken` collection. `middlewares/auth.ts` verifies the access token on every request except `/health`, `POST /auth/register`, `POST /auth/login`, and `POST /auth/refresh`, and attaches `req.user = { id, role, email }`. `middlewares/require-role.ts` gates role-specific routes.

**Why two tokens, not one long-lived one (the original design here):** a single 7-day token was either uncomfortably long-lived (a stolen token stays valid for a week with no way to revoke it short of a global secret rotation) or would force a real login every time it expired. Splitting it lets the access token be short — limiting the blast radius of a leaked token — while the refresh token stays revocable (logout deletes its DB record; each use rotates it, so a replayed/stolen refresh token fails the moment the legitimate client uses it once) and the frontend never has to bother the user: `apiClient`'s response interceptor calls `POST /auth/refresh` exactly once on any `401` and retries the original request, so an expired access token is invisible during an active session.

**Roles:**

| Role          | Can do                                                                                                                                                                                                                                                      |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `candidate`   | Upload resumes, run interviews, view **only their own** resumes/interviews/assessments. Self-registers.                                                                                                                                                     |
| `interviewer` | Everything a candidate can view is scoped to them, but interviewers additionally: read **any** candidate's completed assessments; annotate/adjust an assessment's scores; create/edit interview question templates (role + seniority). Cannot manage users. |
| `admin`       | Everything an interviewer can do, plus: create/deactivate user accounts and assign roles; view system-wide analytics.                                                                                                                                       |

**Provisioning:** one admin account is created by the backend seed script (`pnpm --filter backend seed`, documented in the backend README) — there is no public "sign up as admin." Admins create interviewer accounts (and, if needed, other admin accounts) through an admin-only endpoint. Candidates self-register through a public endpoint. No email verification or password reset flow in v1 (see Future improvement).

**What this means in practice:** every domain document (`Resume`, `Interview`, `Assessment`) carries a `userId` field (an `ObjectId` ref to `User`), populated from `req.user.id` — the backend never trusts a client-supplied owner id. Candidate-facing endpoints filter by `userId === req.user.id`; interviewer/admin-facing read endpoints for reviewing candidates deliberately do not filter by `userId`, since their whole purpose is cross-candidate visibility.

**Future improvement:** password reset, email verification, and OAuth login are not built — tracked here as explicit future work, not an oversight.

## 8b. Architecture Decision — Duplicate Requests & Partial Failures

**Context:** the assessment's senior-level expectations call for explicit handling of "duplicate requests" and "partial failures," beyond the idempotent-by-shape `answers`/`complete` endpoints already covered by FR-7 and §8a.

**Duplicate requests on creation endpoints:** `POST /resumes` and `POST /interviews` create a new resource on every call — unlike `answers`, they are not idempotent by shape. Two layered defenses: (1) the frontend disables the triggering action for the duration of the mutation and never auto-retries (see [COMPONENT_GUIDELINES.md](COMPONENT_GUIDELINES.md) §9) — this alone handles the common case (double-click, impatient re-submit); (2) for a genuinely retried request (e.g. the client times out after the server already committed and retries), both endpoints accept an optional `Idempotency-Key` header — the service checks a short-TTL `{ userId, key } → response` cache before executing and replays the cached response verbatim on a repeat, instead of creating a second resource. **Built for both `resumes` and `interviews`** (`utils/idempotency-cache.ts`, shared between them).

**Partial failures at the AI step:** every endpoint that calls the AI provider (`resumes` extraction, `interviews` question generation, `interviews.complete` assessment generation) treats the AI call and the persistence that follows it as one unit from the caller's point of view — the resource is written to MongoDB only _after_ the AI step (real provider or mock fallback) has produced a Zod-validated result. There is no intermediate persisted state: no resume row with a null/pending profile, no interview with zero questions. Either the whole request succeeds with a complete document, or it fails with an error and nothing is persisted. This is why the deterministic mock fallback (§2, NFR "Reliability") is load-bearing rather than a nice-to-have: it's what turns "the AI provider had a bad day" into a request that still completes with usable (if generic) output, rather than a failed request or a half-written document.

**Double-submit on `interviews.complete` — a genuine exception to "write only after the AI step":** completing is a _state transition_ (`in_progress → completed`), not a plain creation, so it needs its own guard against two concurrent requests both trying to complete the same interview (unlike `resumes`/`interviews` creation, an `Idempotency-Key` doesn't fit here — the client isn't retrying a call it made, the risk is two genuinely concurrent submits, e.g. a slow first click plus an impatient second one). `InterviewsRepository.claimForCompletion()` does the transition atomically in one `findOneAndUpdate({status: 'in_progress'}, {$set: {status: 'completed'}})` — deliberately _before_ calling the AI provider, so only one concurrent request can ever win the claim; a second one gets `409 CONFLICT` immediately rather than racing the first to generate a duplicate assessment. This means the interview's `status` field is briefly `completed` before its assessment exists — the one deliberate exception to the "nothing persisted until the AI step succeeds" rule above. If assessment generation then fails, the claim is rolled back (`status` reverts to `in_progress`) so the interview isn't left `completed` with no assessment attached; a subsequent complete attempt can then retry cleanly.

## 9. Future Scalability Considerations

- Password reset, email verification, and OAuth login (see §8a).
- `AiProvider` is already an interface — adding a second real provider (or a provider-selection strategy per request) requires no call-site changes.
- API is versioned (`/api/v1`) from day one so breaking changes ship as `/api/v2`.

## 10. Folder Organization

Group by feature (frontend) or module (backend); shared code lives strictly below features/modules, never the other way around. See [ARCHITECTURE.md](ARCHITECTURE.md) for the enforced dependency direction.

## 11. Development Workflow

1. Branch from `main` using `feature/<short-description>` or `fix/<short-description>`.
2. `pnpm dev` to run both apps.
3. Before committing: `pnpm typecheck && pnpm lint && pnpm format:check && pnpm test` (or run the `/verify` skill).
4. Commit using Conventional Commits (see [CODING_STANDARDS.md](CODING_STANDARDS.md) §12).
5. Open a PR; review against [CODING_STANDARDS.md](CODING_STANDARDS.md) §15's checklist.

## Related Documents

- [ARCHITECTURE.md](ARCHITECTURE.md) — structural rules and folder trees
- [TECH_STACK.md](TECH_STACK.md) — dependency rationale
- [CODING_STANDARDS.md](CODING_STANDARDS.md) — naming, TS/React/backend rules, git conventions
- [API_GUIDELINES.md](API_GUIDELINES.md) — REST contract
- [COMPONENT_GUIDELINES.md](COMPONENT_GUIDELINES.md) — frontend component conventions
- [PROJECT_RULES.md](PROJECT_RULES.md) — mandatory rules checklist
