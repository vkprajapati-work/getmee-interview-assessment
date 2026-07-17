# GetMee Interview Practice

Practice interviews, get real feedback. Resume-personalized mock interviews with AI-generated questions, autosaved sessions, and detailed scoring — built with React, Node/Express, MongoDB, and a swappable AI provider layer.

Built for a GetMee-inspired senior fullstack take-home assessment ([requirement.pdf](requirement.pdf)).

> **Status: project skeleton + one working vertical slice.** The monorepo tooling, backend plumbing (config/errors/middleware/envelope), and the frontend shell (router/providers/api-client) are built and verified working end to end, proven by a real `health` feature running through the full stack (backend endpoint → frontend hook/component → tests on both sides). The domain features — resume upload, interview practice, and assessment scoring — are not implemented yet. See [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md) for the target design these will be built against.

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Repository structure](#repository-structure)
- [Prerequisites](#prerequisites)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Available scripts](#available-scripts)
- [Architecture](#architecture)
- [Health & monitoring](#health--monitoring)
- [Key decisions & trade-offs](#key-decisions--trade-offs)
- [Future improvements](#future-improvements)
- [Documentation](#documentation)

## Features

**Built:**

- Monorepo tooling (pnpm + Turborepo) with lint/typecheck/test/format wired across both apps.
- Backend: Express app with Zod-validated env config, structured (Winston) logging, a full `AppError` hierarchy + central error handler, the standard success/error response envelope, baseline security middleware (helmet/cors/hpp/mongo-sanitize/rate-limit), and a `GET /api/v1/health` endpoint (reports uptime + live MongoDB connection state) with test coverage.
- Frontend: Vite + React 18 + TypeScript (strict) + Tailwind app shell with routing/providers, a typed API client (`lib/api-client.ts`), and a `health` feature that calls the endpoint above and renders a live status badge (ok / degraded / unreachable) — see [Health & Monitoring](#health--monitoring).

**Planned (see [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md) §8):**

- Resume upload (PDF/DOCX) with extraction into an editable skills/experience/summary profile.
- Interview setup (role, seniority, optional job description) → 5 AI-personalised questions.
- One-question-at-a-time practice session with progress, navigation, and autosave.
- Scored final assessment (overall + relevance/clarity/structure/communication) with strengths, improvement areas, and an improved-answer example.
- Assessment history screen.

## Tech Stack

| Area        | Choices                                                                                                    |
| ----------- | ---------------------------------------------------------------------------------------------------------- |
| Frontend    | React 18, TypeScript, Vite, React Router v6, TanStack Query v5, Axios, Tailwind CSS, React Hook Form + Zod |
| Backend     | Node.js ≥ 20, Express, TypeScript (strict, NodeNext ESM), MongoDB, Mongoose, Zod, Multer                   |
| AI provider | Swappable behind an `AiProvider` interface — mock (default) or Anthropic (opt-in)                          |
| Testing     | Jest + Supertest (backend), Jest + React Testing Library (frontend)                                        |
| Tooling     | pnpm workspaces, Turborepo, ESLint (flat config), Prettier                                                 |

Full rationale for every choice: [docs/TECH_STACK.md](docs/TECH_STACK.md).

## Repository Structure

```text
apps/
  backend/    Express API — layered modules (routes → controller → service → repository → model)
  frontend/   React SPA — feature-based (src/features/<feature>/{api,components,hooks,schemas,types})
docs/         Living architecture/standards documentation
.ai/          AI-assisted workflow docs (Definition of Done, reusable prompts)
.claude/      Agents + skills for AI-assisted scaffolding of this repo
```

## Prerequisites

- Node.js ≥ 20
- pnpm ≥ 9 (`corepack enable` will pick up the pinned `packageManager` version automatically)
- A MongoDB instance — local (`mongodb://localhost:27017`) or [MongoDB Atlas](https://www.mongodb.com/atlas)

## Getting Started

```bash
git clone <this-repo-url>
cd getmee-interview-assessment
pnpm install

cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env
# edit apps/backend/.env if your MongoDB isn't at the default local URI

pnpm dev
```

This starts both apps via Turborepo:

- Backend on `http://localhost:4000` (`GET /api/v1/health` should return `{"success":true,"data":{"status":"ok","mongoConnected":true,...}}`)
- Frontend on `http://localhost:5173` (proxies `/api/*` to the backend, so the session cookie stays same-origin in dev) — the header badge should read "API ok · uptime ..." within a second of load; see [Health & Monitoring](#health--monitoring)

No seed script is needed yet — there's no persisted domain data until the `resumes`/`interviews`/`assessments` modules are built.

## Environment Variables

**`apps/backend/.env`** (see [.env.example](apps/backend/.env.example) for the full annotated list):

| Variable                                                                                | Required                        | Notes                                                                                                   |
| --------------------------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `MONGODB_URI`                                                                           | recommended                     | Defaults to local MongoDB; set to your Atlas URI in production                                          |
| `PORT`                                                                                  | no                              | Default `4000`                                                                                          |
| `CLIENT_URL`                                                                            | no                              | CORS allow-list, comma-separated; unset allows any origin (dev only)                                    |
| `AI_PROVIDER`                                                                           | no                              | `mock` (default, no key needed) or `anthropic`                                                          |
| `ANTHROPIC_API_KEY`                                                                     | only if `AI_PROVIDER=anthropic` | Real AI provider credential                                                                             |
| `SESSION_COOKIE_NAME` / `SESSION_COOKIE_MAX_AGE` / `COOKIE_SECURE` / `COOKIE_SAME_SITE` | no                              | Anonymous session cookie (no login system — see [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md) §8a) |

**`apps/frontend/.env`** (see [.env.example](apps/frontend/.env.example)):

| Variable            | Required | Notes                                                                                     |
| ------------------- | -------- | ----------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL` | no       | Default `/api/v1` — works with the Vite dev proxy and a same-origin production deployment |
| `VITE_APP_NAME`     | no       | Display name in the page title/header                                                     |

## Available Scripts

| Command                             | Purpose                                           |
| ----------------------------------- | ------------------------------------------------- |
| `pnpm dev`                          | Run both apps via Turborepo                       |
| `pnpm build`                        | Build both apps                                   |
| `pnpm lint` / `pnpm typecheck`      | Lint / type-check both apps                       |
| `pnpm test`                         | Run all tests                                     |
| `pnpm format` / `pnpm format:check` | Format / verify formatting (Prettier, repo-wide)  |
| `pnpm --filter <app> <script>`      | Run a script for one app (`backend` / `frontend`) |

## Architecture

```mermaid
flowchart LR
    Browser["Browser SPA\n(React + Vite)"] -->|"HTTPS, credentials: include"| API["Express API\n/api/v1"]
    API --> Mongo[("MongoDB")]
    API --> AI["AiProvider\n(Mock | Anthropic)"]
    API -->|"resume bytes"| Storage[("Local file storage\nuploads/")]
```

Backend: layered modules (`routes → controller → service → repository → model`), one module per collection, standard success/error envelope, Zod validation at every boundary. Frontend: feature-based (`src/features/<feature>/`), TanStack Query for server state, React Hook Form + Zod for forms. Full detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Health & Monitoring

`GET /api/v1/health` is a real liveness/readiness probe, not a placeholder: it reports process `uptimeSeconds` and live `mongoConnected` state (via `mongoose.connection.readyState`), returning `200` even when the database is down so the probe itself stays reachable while surfacing the degraded state in the body. The frontend's `HealthStatusBadge` (header, every page) polls this endpoint and shows one of three states — green "API ok", amber "API ok · DB disconnected", or red "API unreachable" — so a broken backend or database connection is visible in the UI, not just in logs. This is the concrete implementation of the requirement's "include... a health/monitoring note."

## Key Decisions & Trade-offs

- **No login system in v1.** An anonymous `httpOnly sessionId` cookie scopes every document instead of a full account system — satisfies "resume after refresh" without the scope of registration/login/password-reset. Real accounts are a named future improvement, not an oversight. Full rationale: [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md) §8a.
- **Swappable AI provider.** A `MockAiProvider` (deterministic, no API key) is the default so the app runs and is gradeable with zero external dependencies; a real `AnthropicProvider` is opt-in behind the same interface. Every provider output is Zod-validated before persisting, with a fallback to the mock's deterministic result on failure.
- **MongoDB over a relational DB.** Resumes/interviews/assessments are naturally nested/document-shaped (a resume has an extracted profile; an interview has ordered questions and answers) — a document model avoids a join-heavy schema for data that's always read/written as one unit.
- **Docs-before-code scaffolding.** This repo's `docs/`/`.ai/`/`.claude/` suite was written before the domain modules, describing the target architecture so implementation follows a single, consistent design rather than accreting ad-hoc decisions module by module.

## Future Improvements

- Real user accounts with session-merge-on-login (see §8a above).
- Voice recording / speech-to-text answers (explicitly optional in the requirements).
- A deployed demo URL (currently out of scope for this pass).
- CI workflow running the quality gates on push/PR (currently run locally via the `/verify` skill).

## Documentation

| Doc                                                                                                              | Covers                                                        |
| ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md)                                                               | Business context, FR/NFR, feature list, the no-login decision |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)                                                                     | System diagram, folder trees, layering rules                  |
| [docs/TECH_STACK.md](docs/TECH_STACK.md)                                                                         | Dependency rationale, what's explicitly not used              |
| [docs/CODING_STANDARDS.md](docs/CODING_STANDARDS.md)                                                             | Naming, TypeScript/React/backend rules, git conventions       |
| [docs/API_GUIDELINES.md](docs/API_GUIDELINES.md)                                                                 | REST contract, envelope shapes, error codes, pagination       |
| [docs/COMPONENT_GUIDELINES.md](docs/COMPONENT_GUIDELINES.md)                                                     | Frontend component/state/forms conventions                    |
| [docs/PROJECT_RULES.md](docs/PROJECT_RULES.md)                                                                   | Mandatory rules checklist                                     |
| [.ai/AI_WORKFLOW.md](.ai/AI_WORKFLOW.md), [.ai/CHECKLIST.md](.ai/CHECKLIST.md), [.ai/PROMPTS.md](.ai/PROMPTS.md) | AI-assisted workflow, Definition of Done, reusable prompts    |
