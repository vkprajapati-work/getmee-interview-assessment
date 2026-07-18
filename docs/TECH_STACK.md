# Tech Stack

> Every dependency here earned its place — the "why," not just the "what." Add a row before adding a package.

## Frontend

| Dependency                                       | Why                                                                                                                         |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| React 18 + Vite                                  | Fast dev server, minimal config, no framework-level routing/data opinions to fight.                                         |
| TypeScript (strict)                              | Requirement mandates it; catches resume/interview shape mismatches at compile time.                                         |
| React Router v6                                  | Client-side routing for the multi-step upload → setup → interview → assessment flow.                                        |
| TanStack Query v5                                | Server-state cache with built-in loading/error states, retries, and `keepPreviousData` for the paginated history list.      |
| Axios                                            | Interceptor-based error normalization (`ApiError`) and a single place to wire cookie credentials.                           |
| React Hook Form + Zod                            | Uncontrolled forms (profile edit, interview setup) with schema-derived types (`z.infer`) — one schema, one source of truth. |
| Tailwind CSS                                     | Utility-first styling, no CSS-in-JS runtime cost, easy to keep consistent across a small component kit.                     |
| class-variance-authority + clsx + tailwind-merge | shadcn/ui-style variant components without pulling in the shadcn CLI/Radix dependency tree.                                 |
| react-hot-toast                                  | Lightweight global toast for mutation errors, no extra state management needed.                                             |

## Backend

| Dependency                                                                      | Why                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Express                                                                         | Minimal, well-understood, easy to layer explicitly (routes/controller/service/repository/model).                                                                                                                                                                                                                                                                                                                                                                                                               |
| TypeScript (strict, NodeNext ESM)                                               | Requirement mandates it; ESM keeps the module system consistent with the frontend.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| MongoDB + Mongoose                                                              | Resumes/interviews/assessments are naturally document-shaped (nested questions/answers/scores); Mongoose gives schema validation + indexes without a separate migration tool.                                                                                                                                                                                                                                                                                                                                  |
| Zod                                                                             | One validation library shared in spirit with the frontend; validates request bodies _and_ AI provider output before either touches persistence.                                                                                                                                                                                                                                                                                                                                                                |
| Multer (memory storage)                                                         | Resume upload buffering; memory storage (not disk) means the extension-from-MIME-type check happens before anything touches disk.                                                                                                                                                                                                                                                                                                                                                                              |
| Winston                                                                         | Structured JSON logs; pairs with `no-console: error` lint rule so nothing bypasses structured logging.                                                                                                                                                                                                                                                                                                                                                                                                         |
| helmet / cors / hpp / express-mongo-sanitize / express-rate-limit / compression | Baseline security/hardening middleware — cheap to add, expected at senior level.                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Gemini API (optional, `AI_PROVIDER=gemini`) — called via native `fetch`, no SDK | The real implementation of the `AiProvider` interface — see [ARCHITECTURE.md](ARCHITECTURE.md) AI Provider Layer. Node 20's built-in `fetch`/`AbortSignal.timeout` cover the single REST call (`generateContent`) this needs, so no `@google/*` SDK dependency is justified for one endpoint. Not a hard dependency: the app runs fully on the mock provider with zero API keys configured, and any Gemini failure (bad/missing key, timeout, malformed output) falls back to the mock provider automatically. |
| bcryptjs                                                                        | Password hashing for real accounts (see `docs/PROJECT_CONTEXT.md` §8a). Pure-JS (no native build step, unlike `bcrypt`) — one less thing to break across contributor machines/CI for a take-home assessment.                                                                                                                                                                                                                                                                                                   |
| jsonwebtoken                                                                    | Signs/verifies the `accessToken` JWT issued on login and stored in an `httpOnly` cookie — the de facto standard for stateless session tokens in Node.                                                                                                                                                                                                                                                                                                                                                          |

## Testing

| Dependency                               | Why                                                                            |
| ---------------------------------------- | ------------------------------------------------------------------------------ |
| Jest (both apps)                         | One test runner, co-located `*.test.ts(x)` files next to the code they cover.  |
| Supertest (backend)                      | Integration-style tests against the real Express app without a running server. |
| React Testing Library + jsdom (frontend) | Tests behavior (what the user sees/does), not implementation details.          |

## Tooling

| Dependency                    | Why                                                                                                                                |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| pnpm workspaces               | Fast, disk-efficient installs; native workspace protocol if `packages/*` is ever added.                                            |
| Turborepo                     | Task graph + caching for `dev`/`build`/`lint`/`typecheck`/`test` across both apps.                                                 |
| ESLint (flat config, per app) | `@typescript-eslint` strict rules, `no-explicit-any: error`, `no-console: error` (backend) / `error, allow: ['error']` (frontend). |
| Prettier                      | Formatting only — never fights ESLint (config uses `eslint-config-prettier`).                                                      |

## Version Policy

Node ≥ 20, pnpm ≥ 9 (enforced via root `package.json` `engines`), `packageManager` pinned to `pnpm@9.3.0` for reproducible installs.

## Explicitly Not Used (and why)

- **Redux / Zustand** — TanStack Query + local component state + URL params cover every state need here; no case for a global client-state store yet.
- **Next.js** — no SSR/SEO requirement for an authenticated-by-session practice tool; Vite's dev loop is faster for this scope.
- **CSS-in-JS** — Tailwind covers styling needs without a runtime cost.
- **A real vector DB / RAG pipeline** — resume text is short enough to pass directly in the AI provider's prompt context; no retrieval step is needed at this scale.
- **A message queue for AI calls** — interview/assessment generation is a single request-response call per session, not a background job at this scale; revisit if question/assessment generation becomes slow enough to need async processing.
- **`@google/genai` / `@anthropic-ai/sdk`** — the Gemini provider makes one REST call (`generateContent`) per invocation; Node 20's built-in `fetch` covers that without pulling in a full SDK. Revisit only if a future provider needs streaming, function-calling, or multi-turn session state the raw REST call doesn't cover cleanly.
