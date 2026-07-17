# Project Context

> The single source of truth for what this app is and why. Read this before touching any code.

## 1. Project Overview

GetMee Interview Practice is a React SPA + Express/MongoDB REST API that lets a candidate upload a resume, get it turned into a structured profile, complete a short AI-personalised mock interview, and receive a scored assessment with actionable feedback. Source requirements: [requirement.pdf](../requirement.pdf) (a GetMee-inspired senior fullstack take-home assessment).

## 2. Business Requirements

- A candidate should be able to go from "I have a resume" to "I have interview feedback" in one sitting, without creating an account.
- The AI layer (resume parsing, question generation, scoring) must be swappable — a real provider today, a different one tomorrow, and a documented mock fallback whenever a provider is unavailable or unconfigured.
- Every step of the flow must be resilient: refreshing the page, losing network for a moment, or double-clicking "submit" must never corrupt or duplicate a session.

## 3. Functional Requirements

| ID   | Requirement                                                                                                                                                                        |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-1 | Upload a resume (PDF or DOCX) with file-type and file-size validation.                                                                                                             |
| FR-2 | Extract (or simulate extraction of) skills, experience, and a short candidate summary from the resume.                                                                             |
| FR-3 | Let the candidate review and edit the extracted profile before starting an interview.                                                                                              |
| FR-4 | Select a target role and seniority, optionally paste a job description.                                                                                                            |
| FR-5 | Generate five interview questions personalised to the resume and target role, via a swappable AI provider interface.                                                               |
| FR-6 | Run a one-question-at-a-time practice session with visible progress and clear navigation.                                                                                          |
| FR-7 | Autosave each answer and let an interrupted session resume after a refresh.                                                                                                        |
| FR-8 | On completion, generate an overall score plus category scores (relevance, clarity, structure, communication), strengths, improvement areas, and one example of an improved answer. |
| FR-9 | Persist the completed assessment and list past assessments on a simple history screen.                                                                                             |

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

**MVP (build this):** resume upload + extraction + profile edit; interview setup + question generation; one-question-at-a-time practice with autosave; completion + scored assessment; assessment history list; health endpoint.

**Nice to have (not required for v1):** voice/speech-to-text answers, real user accounts, deployed demo URL, admin/analytics dashboard.

## 8a. Architecture Decision — No Login System, Anonymous Session Cookies

**Context:** requirement.pdf asks only to "address... authentication assumptions," not to build a login system, and explicitly favours a solution that's "polished... without becoming unnecessarily large."

**Resolved:** an anonymous, `httpOnly` `sessionId` cookie (UUID, `SameSite=Lax`) is issued on a candidate's first request and scopes their resumes/interviews/assessments. This alone satisfies "resume after refresh" (FR-7) — the cookie persists across reloads — without the scope of a full account system (registration, login, password reset, session-merge-on-login).

**What this means in practice:** every domain document (`Resume`, `Interview`, `Assessment`) carries a `sessionId` field; the backend never trusts a client-supplied id for that field — it's always read from the request cookie, set server-side. There is no cross-device history and no recovery if cookies are cleared.

**Future improvement:** add real accounts (email/password or OAuth) with a session-merge-on-login step that re-parents anonymous-session documents to the new account. Tracked here rather than built now because it's out of scope for the assessment's actual grading criteria.

## 8b. Architecture Decision — Duplicate Requests & Partial Failures

**Context:** the assessment's senior-level expectations call for explicit handling of "duplicate requests" and "partial failures," beyond the idempotent-by-shape `answers`/`complete` endpoints already covered by FR-7 and §8a.

**Duplicate requests on creation endpoints:** `POST /resumes` and `POST /interviews` create a new resource on every call — unlike `answers`, they are not idempotent by shape. Two layered defenses: (1) the frontend disables the triggering action for the duration of the mutation and never auto-retries (see [COMPONENT_GUIDELINES.md](COMPONENT_GUIDELINES.md) §9) — this alone handles the common case (double-click, impatient re-submit); (2) for a genuinely retried request (e.g. the client times out after the server already committed and retries), both endpoints accept an optional `Idempotency-Key` header — the service checks a short-TTL `{ sessionId, key } → response` cache before executing and replays the cached response verbatim on a repeat, instead of creating a second resource. **Not built in the current pass** — no `resumes`/`interviews` module exists yet; this is the contract the `new-backend-module` skill applies when they are.

**Partial failures at the AI step:** every endpoint that calls the AI provider (`resumes` extraction, `interviews` question generation, `interviews.complete` assessment generation) treats the AI call and the persistence that follows it as one unit from the caller's point of view — the resource is written to MongoDB only _after_ the AI step (real provider or mock fallback) has produced a Zod-validated result. There is no intermediate persisted state: no resume row with a null/pending profile, no interview with zero questions. Either the whole request succeeds with a complete document, or it fails with an error and nothing is persisted. This is why the deterministic mock fallback (§2, NFR "Reliability") is load-bearing rather than a nice-to-have: it's what turns "the AI provider had a bad day" into a request that still completes with usable (if generic) output, rather than a failed request or a half-written document.

## 9. Future Scalability Considerations

- Real user accounts + session merge (see §8a).
- `AiProvider` is already an interface — adding a second real provider (or a provider-selection strategy per request) requires no call-site changes.
- `location`-free today; if multi-tenant support is ever needed, `sessionId` → `userId` is a straightforward migration path since every document already carries an owner field.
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
