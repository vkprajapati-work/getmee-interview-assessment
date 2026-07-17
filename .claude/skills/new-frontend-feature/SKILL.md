---
name: new-frontend-feature
description: Scaffold a feature module under apps/frontend/src/features/<name>. Use for any new user-facing frontend feature (e.g. resume, interview, assessment).
---

# New Frontend Feature

Scaffolds a feature module under `apps/frontend/src/features/<name>/{api,components,hooks,schemas,types,index.ts}`. See [docs/COMPONENT_GUIDELINES.md](../../../docs/COMPONENT_GUIDELINES.md) and [docs/ARCHITECTURE.md](../../../docs/ARCHITECTURE.md) (Frontend section) for the full rationale.

## Steps

1. **Preconditions** — confirm the feature doesn't already exist; confirm this isn't better added to an existing feature.
2. **Create only the folders you need** — `schemas/` only if the feature has a form; `api/` only if it calls the backend.
3. **Schemas first** — `schemas/<name>-form-schema.ts`: Zod schema + `z.infer` type, plus a DTO→form-defaults mapper if editing an existing resource.
4. **API layer** — `api/query-keys.ts` (key factory: `.all`, `.lists()`, `.list(params)`, `.detail(id)`) and `api/<name>-api.ts` (plain async functions wrapping the shared `apiClient`, typed against [docs/API_GUIDELINES.md](../../../docs/API_GUIDELINES.md) envelope shapes).
5. **Hooks** — `hooks/use-<name>.ts`: TanStack Query wrapping the API layer. Paginated queries use `placeholderData: keepPreviousData`. Mutations invalidate the relevant key range in `onSuccess`.
6. **Components** — presentational + container components, ≤ ~150 lines each. Reuse `components/ui`/`components/common` before writing a new primitive.
7. **States** — every state that applies to this feature ([docs/COMPONENT_GUIDELINES.md](../../../docs/COMPONENT_GUIDELINES.md) §9-15: loading, error/retry/network-error, empty, upload, validation, autosave, recovery-on-reload) is part of this step, not a follow-up. Position/step state (e.g. current question index) goes in the URL.
8. **Wire into the router** — add the route(s) to `app/router.tsx`, lazy-loaded.
9. **Barrel** — `index.ts` exports only the page component(s), any hook the router/layouts need, and public types.
10. **Tests** — co-located RTL test(s) for the main interactive component; a schema test if step 3 applied.
11. Run `/verify`.

## Hard rules

- No `any`, no `@ts-ignore`.
- No cross-feature imports — promote to `components/common`/`hooks/` if a second feature needs the same thing.
- No new dependency without a [docs/TECH_STACK.md](../../../docs/TECH_STACK.md) rationale row in the same PR.
- All requests go through `lib/api-client.ts` with `credentials: 'include'` — the session cookie is how the backend scopes data, not anything sent explicitly by this feature.
