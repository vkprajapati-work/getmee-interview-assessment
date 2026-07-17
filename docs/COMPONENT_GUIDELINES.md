# Component Guidelines (Frontend)

## 1. Component File Anatomy

Imports (external → `@/` alias → relative → types) → types/props interface → component function → (co-located sub-components only if trivial and private). One default export per file for pages; named exports for everything reusable.

## 2. Folder Structure

A component starts in its feature's `components/`. Promote it to `components/common/` only once a second, unrelated feature needs the same component (rule of three still governs the _third_ occurrence for extraction into `packages/*`, but promotion within the frontend app to `common/` is cheaper and can happen at the second occurrence).

## 3. Hooks Pattern

Every feature wraps TanStack Query in its own hooks (`use-interview.ts`, not raw `useQuery` calls in components). Query keys come from a per-feature factory (`interviewKeys.all`, `.list(params)`, `.detail(id)`) so invalidation targets are typed and consistent. Mutations invalidate the relevant key range in `onSuccess`.

## 4. Forms

React Hook Form + `zodResolver`, one schema per form, `z.infer` for the input type. On a submit-time API failure, `setError('root', { message })` and render it — don't throw an unhandled promise rejection.

## 5. State Management

| State kind                                     | Where it lives                                                                |
| ---------------------------------------------- | ----------------------------------------------------------------------------- |
| Server data (resumes, interviews, assessments) | TanStack Query                                                                |
| Form input                                     | React Hook Form                                                               |
| Current step / current question index          | URL (search param or path param) — refresh-safe                               |
| Pure UI (dialog open/closed, hover)            | Local `useState`                                                              |
| Cross-cutting app state                        | None yet — no global store; add one only if a real cross-feature need appears |

## 6. Styling

Tailwind utility classes + `cn()` (clsx + tailwind-merge) for conditional classes. Variants via `class-variance-authority` (`cva`), matching the `components/ui` kit's existing primitives. No inline hex colors — use the `primary` palette defined in `tailwind.config.ts`. No CSS-in-JS.

## 7. UI Composition

Prefer composable primitives (`<Card><CardHeader/><CardContent/></Card>`) over a single component with many boolean/variant props. Reuse `components/ui` primitives before styling a raw HTML element by hand.

## 8. Reusability Rules

Search `components/ui`, `components/common`, and existing feature `hooks/`/`lib/` before writing anything new. A near-duplicate is a sign the existing piece needs a prop, not a sibling file.

## 9. Loading States (FR-6, FR-7)

Every async boundary (resume upload, question generation, answer save, assessment fetch, history list) shows a `Spinner`/`Skeleton` — never a blank screen — and disables the triggering action while in flight (no double-submit on "Start interview" or "Complete"). This is the first line of defense against duplicate requests — see [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) §8b.

## 10. Error & Retry States (all FR)

Every query/mutation that can fail renders an `ErrorState` with an explicit **retry** action inline, in addition to (not instead of) the global toast for mutations. A **network error** (request never reached the server — offline, timeout, DNS) and a server-returned error both render through the same `ErrorState`, but the message differs: network errors say so plainly ("Can't reach the server — check your connection and retry") rather than showing a generic/server-shaped message. Both need a way forward, not just a notification.

## 11. Empty States

The history list renders an `EmptyState` ("No completed interviews yet") rather than an empty table when a session has no assessments.

## 12. Upload State (FR-1)

The resume upload control shows its own three-part state distinct from the generic loading/error states above: **idle** (drop zone / file picker, accepted types and size limit visible up front), **in-progress** (progress indicator, upload cancellable), and **rejected** (a specific reason — wrong file type vs. too large vs. server error — not a generic "upload failed").

## 13. Validation States (FR-3, FR-4)

Field-level validation (profile edit, interview setup) surfaces inline, next to the field, the moment a field is blurred or submit is attempted — never only as a toast. Every invalid field sets `aria-invalid="true"` and `aria-describedby` pointing at its error text (see [CODING_STANDARDS.md](CODING_STANDARDS.md) §11); the schema (`schemas/*-form-schema.ts`) is the single source of both the error message and the accepted shape.

## 14. Autosave State (FR-7)

The practice session autosaves each answer on a debounce (input pause) and on navigating to the next question — no explicit "Save" button on the answer form. A small inline indicator ("Saving…" / "Saved" / "Save failed — retrying") reflects the underlying mutation's `isPending`/`isSuccess`/`isError` state so the candidate never has to wonder whether an answer was captured before navigating away.

## 15. Recovery State (FR-7, PROJECT_CONTEXT §8a)

On loading `/interview/:id`, the page always fetches the interview first and renders from server state — it never assumes a fresh session. If the interview has saved answers, the practice session opens on the first _unanswered_ question with prior answers pre-filled, not question one. This is what makes "resume after refresh" (and reopening the tab later, within the session cookie's lifetime) actually work from the user's perspective, not just at the API level.
