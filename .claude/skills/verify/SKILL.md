---
name: verify
description: Run this repo's quality gates after making a change. Referenced by every other skill and by .ai/CHECKLIST.md as the Definition of Done gate-runner.
---

# Verify

Run every gate below from the repo root. Report exactly which ones you ran and their actual result — never imply a gate passed without running it, and never silently skip one (mark it N/A with a reason instead).

## Gates

| Gate                | Command             | Notes                                                                                                                       |
| ------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Format check        | `pnpm format:check` | Run `pnpm format` to auto-fix, then re-check.                                                                               |
| Lint                | `pnpm lint`         | Runs both apps' ESLint flat configs via Turborepo.                                                                          |
| Typecheck           | `pnpm typecheck`    | `tsc --noEmit` in both apps.                                                                                                |
| Test                | `pnpm test`         | Jest in both apps; use `pnpm --filter backend test` / `--filter frontend test` to scope to one.                             |
| Build (if relevant) | `pnpm build`        | Required if the change touches anything that affects the production build (not needed for a docs-only or test-only change). |

## Current state (keep this in sync as modules are added)

- `apps/backend`: `health` module only. Its Supertest suite (`health.routes.test.ts`) covers the success envelope (including `mongoConnected`) and the 404 error envelope.
- `apps/frontend`: router/provider shell, `lib/api-client.ts` + `types/api.ts`, and one feature — `features/health` (`HealthStatusBadge`), with RTL tests covering the ok/degraded/unreachable states.
- No CI workflow runs these gates automatically yet — see `.github/workflows/ci.yml` once added; until then, running `/verify` locally is the only gate.

## Beyond the gates

For any change with runtime behavior (not docs-only), actually exercise it: `pnpm dev` and curl the affected endpoint, or load the affected page in a browser. A green typecheck/lint/test run does not mean the feature works end to end — it means the code is well-formed.

## Report honestly

State plainly: which gates you ran, which passed, which failed (and why), and which you're marking N/A (and why). Do not claim "all tests pass" if you only ran typecheck.
