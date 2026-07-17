# AI Workflow

How Claude (or any AI assistant) should work in this repo, end to end.

## 1. Understand before writing

Read [docs/PROJECT_CONTEXT.md](../docs/PROJECT_CONTEXT.md) first. Then read the specific guideline doc for what you're about to touch ([ARCHITECTURE.md](../docs/ARCHITECTURE.md) for structure, [API_GUIDELINES.md](../docs/API_GUIDELINES.md) for backend contracts, [COMPONENT_GUIDELINES.md](../docs/COMPONENT_GUIDELINES.md) for frontend patterns). Then read the existing code you're about to change or extend.

## 2. Check for reuse before creating

Search `components/ui`, `components/common`, feature `hooks/`/`lib/` (frontend) or existing modules' `shared/`/`utils/` (backend) before writing a new file. For module/feature-shaped work, use `/new-backend-module` or `/new-frontend-feature` rather than freehanding the folder structure.

## 3. Justify new dependencies

Before running `pnpm add`, add a rationale row to [docs/TECH_STACK.md](../docs/TECH_STACK.md) in the same PR. Prefer the platform and existing dependencies.

## 4. Refactoring discipline

State the impact and affected call sites before changing existing code. Keep behavior identical unless you explicitly say what changes and why. Never mix a refactor with a feature change in one commit.

## 5. Build order for new work

Schemas (Zod) → types (`z.infer`) → data layer (repository/model on backend, api/hooks on frontend) → UI/controllers. Loading/error/empty states and tests are part of the same change, not a follow-up PR.

## 6. Verify before calling it done

Run the `/verify` skill (or its gate commands manually):

| Gate                | Command             |
| ------------------- | ------------------- |
| Format check        | `pnpm format:check` |
| Lint                | `pnpm lint`         |
| Typecheck           | `pnpm typecheck`    |
| Tests               | `pnpm test`         |
| Build (if relevant) | `pnpm build`        |

Beyond the automated gates: actually exercise the change (curl the endpoint, load the page) for anything with runtime behavior — a green typecheck doesn't mean the feature works.

## 7. Definition of Done

Walk [.ai/CHECKLIST.md](CHECKLIST.md) before declaring anything finished. Mark N/A items explicitly — never skip silently. Report exactly which gates ran and their outcome; never imply a gate passed without running it.
