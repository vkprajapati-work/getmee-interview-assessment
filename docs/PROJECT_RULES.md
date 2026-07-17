# Project Rules

> Mandatory. Binding on humans and AI assistants alike. Not suggestions.

## TypeScript

1. `strict: true` on both apps, always.
2. No `any`. No `@ts-ignore`.
3. Types derive from Zod schemas (`z.infer`) wherever a schema exists for that shape.

## Architecture

4. Backend layering is one-directional: `routes → controller → service → repository → model`. No layer skips the one below it.
5. Frontend features never deep-import another feature's internals. Shared code lives in `components/ui`, `components/common`, `hooks/`, `lib/` — never the reverse.
6. Config is read only through the validated env module in each app — never a raw `process.env`/`import.meta.env` access elsewhere.
7. The AI provider is always accessed through the `AiProvider` interface — never call a specific provider's SDK from a service or controller directly.

## Code Quality

8. Every new endpoint is Zod-validated at the boundary (`body`/`params`/`query`).
9. Every thrown error is an `AppError` subclass, never a bare `Error` or a bare `AppError`.
10. No duplication across a third occurrence — extract per the rule of three ([CODING_STANDARDS.md](CODING_STANDARDS.md) §9).
11. Components stay under ~150 lines; split when they grow past that.

## Boundaries & Contracts

12. All API responses use the standard success/error envelope ([API_GUIDELINES.md](API_GUIDELINES.md)) — no ad-hoc response shapes.
13. All routes live under `/api/v1`.
14. No new dependency without a rationale row in [TECH_STACK.md](TECH_STACK.md), added in the same PR.
15. Resumes/interviews/assessments are always scoped by the caller's session — no endpoint accepts a client-supplied session/user id for authorization purposes.

## Process

16. Docs are law: if code must diverge from `docs/`, update the doc in the same PR — don't let them drift.
17. Run the `/verify` skill (or its gate commands manually) before considering any change done.
18. Conventional Commits for every commit message.
19. State the impact and affected call sites before refactoring; never mix a refactor with a feature change in one commit.
20. When a requirement is ambiguous, choose the simplest solution consistent with the docs and state the assumption explicitly (in the PR description or a code comment where genuinely non-obvious).
21. N/A checklist items are marked N/A explicitly — never silently skipped.
22. Report verification results honestly: state exactly which gates ran and their outcome, never imply a gate passed without running it.

## For Claude / AI Assistants Specifically

- Read [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) first, every session, before touching code.
- Never invent structure that isn't in [ARCHITECTURE.md](ARCHITECTURE.md) — if the right place for a new file is unclear, that's a sign to re-read the doc, not to guess.
- Use `/new-backend-module` or `/new-frontend-feature` for anything module/feature-shaped; use `/new-shared-package` only once its gate condition is actually met.
- Walk [.ai/CHECKLIST.md](../.ai/CHECKLIST.md) and run `/verify` before declaring a task done.
