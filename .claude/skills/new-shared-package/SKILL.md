---
name: new-shared-package
description: Extract packages/shared — gated, only when the rule-of-three trigger is actually met. Check this skill before duplicating a schema/type a third time.
---

# New Shared Package

**Gate check first.** This skill only proceeds if the _same_ schema/type has been duplicated across `apps/backend` and `apps/frontend` (or across two backend modules, or two frontend features) for a **third** time. If this is the first or second occurrence, stop here and tell the user extraction is premature — duplicate it once more instead ([docs/CODING_STANDARDS.md](../../../docs/CODING_STANDARDS.md) §9, rule of three).

## When triggered

1. Add `packages/*` to `pnpm-workspace.yaml`.
2. Scaffold `packages/shared/{src/{schemas,types,index.ts},package.json,tsconfig.json}`.
3. **Move, don't copy** the duplicated code into `packages/shared/src/`.
4. Wire `workspace:*` dependencies into both `apps/backend/package.json` and `apps/frontend/package.json` as needed.
5. **Scope restriction:** `packages/shared` holds validation schemas and types only — never runtime server code (no Mongoose models, no Express-specific code) and never anything that isn't safe to bundle into the browser.
6. Update [docs/ARCHITECTURE.md](../../../docs/ARCHITECTURE.md)'s repository structure diagram and monorepo layout to reflect the new package.
7. Run `/verify` repo-wide (both apps must still typecheck/lint/test/build against the moved code).

## Why the gate exists

Premature extraction creates an indirection layer before there's a real reuse need, and shared packages are more expensive to change later (two consumers instead of one) than a small duplication is to tolerate. Two occurrences is a coincidence; three is a pattern.
