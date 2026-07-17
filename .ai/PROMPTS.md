# Reusable Prompts

Ready-to-use prompts for common tasks in this repo. Replace `<placeholders>` before using.

## Create a backend module

> Use `/new-backend-module` to scaffold `<module-name>` under `apps/backend/src/modules/`. It should own the `<collection-name>` collection. Endpoints: `<list endpoints>`. Follow the layering in docs/ARCHITECTURE.md and the envelope/error conventions in docs/API_GUIDELINES.md. Add Supertest coverage for the happy path, a 400 validation case, and a 404 case.

## Create a frontend feature

> Use `/new-frontend-feature` to scaffold `<feature-name>` under `apps/frontend/src/features/`. It needs: `<api calls needed>`, `<forms needed, if any>`, `<components needed>`. Follow docs/COMPONENT_GUIDELINES.md for state management and docs/CODING_STANDARDS.md for file naming. Include loading/error/empty states and a co-located RTL test for the main interactive component.

## Create a full-stack CRUD slice

> Build `<resource-name>` end to end: backend module (`/new-backend-module`) exposing `<endpoints>`, then the matching frontend feature (`/new-frontend-feature`) consuming it. Schemas first (Zod on the backend, mirrored/derived on the frontend), then data layer, then UI. Run `/verify` when both sides are done.

## Add AI provider support for a new capability

> Add `<capability>` to the `AiProvider` interface in `apps/backend/src/modules/ai/`. Implement it in both `MockAiProvider` (deterministic, no external call) and `AnthropicProvider` (real call via `@anthropic-ai/sdk`). Validate the provider's return shape with Zod in the calling service before persisting it, and fall back to the mock implementation's result if validation fails or the real provider throws.

## Refactor existing code

> Refactor `<file/module>` to `<goal>`. Before changing anything, list every call site affected. Keep behavior identical unless stated otherwise — call out explicitly any behavior that changes. Don't combine this with unrelated feature work.

## Review a change

> Review the diff for `<area>` against docs/CODING_STANDARDS.md §15's checklist. Flag layer-boundary violations, missing validation, missing loading/error/empty states, and any new dependency without a docs/TECH_STACK.md rationale row.

## Fix a bug

> `<bug description>`. Find the root cause (not just where the symptom surfaces), fix it, and add a regression test that would have caught it. If the fix touches a layer boundary rule in docs/ARCHITECTURE.md, say so explicitly before changing it.

## Add tests

> Add test coverage for `<file/module>`: `<specific behavior to cover>`. Backend: Jest + Supertest, co-located `*.test.ts`, mock the repository via the constructor-injection default-param pattern. Frontend: Jest + React Testing Library, co-located `*.test.tsx`, test behavior (what the user sees/does) not implementation details.
