# Definition of Done

A task is done only when every applicable item below passes. Mark N/A items explicitly — never skip silently.

## Automated gates

- [ ] `pnpm format:check` passes
- [ ] `pnpm lint` passes
- [ ] `pnpm typecheck` passes
- [ ] `pnpm test` passes (new business logic / new interactive component has a co-located test)
- [ ] `pnpm build` passes (if the change touches build output)

## Code quality

- [ ] No duplication of an existing component/hook/utility/service method
- [ ] New files placed exactly where [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md) prescribes
- [ ] No debug `console.log` / commented-out code left behind
- [ ] No `any`, no `@ts-ignore`

## UI (frontend changes only)

- [ ] Responsive at mobile/tablet/desktop widths
- [ ] Keyboard-operable, labelled inputs, visible focus states
- [ ] Loading, error, and empty states all present and distinct
- [ ] No `dangerouslySetInnerHTML`

## Data & API (backend changes only)

- [ ] Request validated with Zod (`body`/`params`/`query`) before the controller runs
- [ ] Response uses the standard success/error envelope
- [ ] New/changed endpoint documented in [docs/API_GUIDELINES.md](../docs/API_GUIDELINES.md)
- [ ] No secrets committed; new env vars added to `.env.example`
- [ ] Indexes added for any newly-queried field

## Production readiness

- [ ] Errors handled — thrown as an `AppError` subclass, never leaked raw to the client
- [ ] Docs updated in the same PR if behavior changed
- [ ] Commit message follows Conventional Commits
- [ ] Verification results reported honestly (which gates ran, what passed/failed)
