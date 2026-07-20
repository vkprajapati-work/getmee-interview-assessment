# API Guidelines

## URL Conventions

Plural nouns, versioned prefix, no trailing slash: `/api/v1/<resource>`. Sub-resources nest one level: `/api/v1/interviews/:id/answers`. `PATCH` for partial updates, never `PUT`.

## Endpoint Map

| Method | Path                              | Purpose                                                                               | Module (planned)      |
| ------ | --------------------------------- | ------------------------------------------------------------------------------------- | --------------------- |
| GET    | `/api/v1/health`                  | Liveness/readiness probe                                                              | `health` (built)      |
| POST   | `/api/v1/auth/register`           | Candidate self-registration (email/password)                                          | `users` (built)       |
| POST   | `/api/v1/auth/login`              | Log in (any role); issues the `accessToken` + `refreshToken` cookies                  | `users` (built)       |
| POST   | `/api/v1/auth/refresh`            | Exchange a valid refresh token for a new, rotated pair (public — see below)           | `users` (built)       |
| POST   | `/api/v1/auth/logout`             | Revoke the refresh token server-side and clear both cookies                           | `users` (built)       |
| GET    | `/api/v1/users/me`                | Current authenticated user (any role)                                                 | `users` (built)       |
| GET    | `/api/v1/users`                   | List users, paginated (admin only)                                                    | `users` (built)       |
| POST   | `/api/v1/users`                   | Create an interviewer/admin account (admin only)                                      | `users` (built)       |
| PATCH  | `/api/v1/users/:id`               | Update a user's role/active status (admin only)                                       | `users` (built)       |
| POST   | `/api/v1/resumes`                 | Upload a resume, extract profile (skills/experience/summary)                          | `resumes` (built)     |
| GET    | `/api/v1/resumes/:id`             | Retrieve a resume (owner only) — supports refreshing mid profile-review               | `resumes` (built)     |
| PATCH  | `/api/v1/resumes/:id`             | Edit the extracted profile before starting an interview                               | `resumes` (built)     |
| POST   | `/api/v1/interviews`              | Create a personalised interview session (role, seniority, JD, resumeId → 5 questions) | `interviews` (built)  |
| GET    | `/api/v1/interviews/:id`          | Load or resume an interview (questions + saved answers + position)                    | `interviews` (built)  |
| POST   | `/api/v1/interviews/:id/answers`  | Save an answer — upsert by `(interviewId, questionId)`, safely idempotent             | `interviews` (built)  |
| POST   | `/api/v1/interviews/:id/complete` | Complete the session, generate the assessment (guarded against double-submit)         | `interviews` (built)  |
| GET    | `/api/v1/assessments/:id`         | Retrieve a completed assessment                                                       | `assessments` (built) |
| GET    | `/api/v1/assessments`             | Paginated history list for the current candidate                                      | `assessments` (built) |

All endpoints except `/health`, `POST /auth/register`, `POST /auth/login`, and `POST /auth/refresh` require the `accessToken` JWT cookie (`middlewares/auth.ts`). Candidate-facing resource endpoints (`resumes`, `interviews`, `assessments`) are implicitly scoped to `req.user.id` — see [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) §8a. There is no way for a candidate to fetch another candidate's data even with a guessed id. Interviewer/admin read endpoints for reviewing candidates are deliberately **not** scoped by `userId`, since cross-candidate visibility is their purpose; those routes are instead gated by `requireRole('interviewer', 'admin')`.

**Access/refresh token flow:** `accessToken` is short-lived (15m default) and drives every authorization check; `refreshToken` is long-lived (30d default), opaque (not a JWT), single-use, and revocable. `POST /auth/refresh` authenticates via the `refreshToken` cookie specifically (not `accessToken`) and returns a brand-new pair, rotating (deleting) the one it was given — a replayed refresh token fails exactly like an unknown one. The frontend never prompts the user to re-authenticate just because the access token expired: `apiClient`'s response interceptor calls `/auth/refresh` once on any `401` and retries the original request; only a **failed** refresh (expired/revoked/never-existed refresh token) surfaces as a real logout.

The frontend's `features/auth` (`apps/frontend/src/features/auth`) is the sole consumer of `register`/`login`/`logout`/`users/me`: `ProtectedRoute` gates every authenticated route on `GET /users/me`, redirecting to `/login` on a `401` and rendering an `ErrorState` (not a redirect) for any other failure so an unreachable API is never mistaken for "logged out".

## Idempotency

`POST /resumes` and `POST /interviews` create a new resource on every call and are not idempotent by shape (unlike `answers`, which upserts). Both accept an optional `Idempotency-Key` header (client-generated UUID); the service checks a short-TTL `{ userId, key } → response` cache before executing and replays the cached response verbatim on a repeated key instead of creating a second resource. Both `resumes` and `interviews` implement this today, sharing the same `utils/idempotency-cache.ts` (an in-memory `Map` with a 5-minute TTL — adequate for a single-instance deployment; a multi-instance deployment would need a shared store like Redis instead). Full rationale: [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) §8b.

**Resumes:** `POST /resumes` is `multipart/form-data` with a single `resume` field — candidate-only (`requireRole('candidate')`). The upload is validated by sniffing its actual byte content (`file-type`), never the client-supplied `Content-Type` or filename; only PDF and DOCX are accepted. Text is extracted (`pdf-parse` / `mammoth`) and passed to the `AiProvider` for structured extraction; the AI call and the Mongo write are treated as one unit — nothing is persisted until a Zod-validated profile exists (see §8b). The raw file is stored on local disk under `LOCAL_STORAGE_ROOT`, named from a generated UUID (never the client's original filename); `storagePath` is never exposed in API responses.

**Interviews & assessments:** all four `interviews` routes and both `assessments` routes are candidate-only (`requireRole('candidate')`) and scoped to `req.user.id` — **interviewer/admin cross-candidate visibility, score annotation, and question templates (FR-11/FR-12) are not built in this pass**, tracked as an explicit follow-up, not an oversight (see §8a). `POST /interviews` reads the given `resumeId` through `ResumesService.getById()` (so a resume that doesn't exist, or isn't this candidate's own, is a `404` here too) before generating 5 questions via the `AiProvider`; it supports `Idempotency-Key` the same way `POST /resumes` does. `POST /interviews/:id/complete` is guarded against a double-submit with an atomic claim (`status: in_progress → completed` in one `findOneAndUpdate`, not a read-then-write) — a second concurrent call gets `409 CONFLICT` instead of racing the first; if assessment generation fails after the claim succeeds, the claim is rolled back to `in_progress` rather than leaving the interview `completed` with no assessment. `POST /interviews/:id/complete` returns the newly created assessment directly (not just the updated interview), so the frontend can render results without an extra round trip.

## Success Envelope

```json
{ "success": true, "data": {/* resource */} }
```

Paginated success adds `meta`:

```json
{
  "success": true,
  "data": [/* items */],
  "meta": { "page": 1, "limit": 10, "total": 23, "totalPages": 3 }
}
```

## Error Envelope

```json
{
  "success": false,
  "error": { "code": "NOT_FOUND", "message": "Interview not found", "details": [] }
}
```

`details` (an array of `{ field, message }`) is present only for validation errors.

## Error Code Table

| Code                | HTTP Status | Meaning                                                                                                           |
| ------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------- |
| `VALIDATION_ERROR`  | 400         | Request body/params/query failed Zod validation                                                                   |
| `BAD_REQUEST`       | 400         | Malformed request that isn't a schema validation failure                                                          |
| `UNAUTHORIZED`      | 401         | Missing/invalid/expired `accessToken` cookie                                                                      |
| `FORBIDDEN`         | 403         | Authenticated, but the caller's role isn't allowed to perform this action                                         |
| `NOT_FOUND`         | 404         | Resource, or route, doesn't exist                                                                                 |
| `CONFLICT`          | 409         | Duplicate-key or state-conflict (e.g. completing an already-completed interview)                                  |
| `PAYLOAD_TOO_LARGE` | 413         | Resume upload exceeds `MAX_UPLOAD_SIZE_BYTES`                                                                     |
| `RATE_LIMITED`      | 429         | Too many requests in the configured window                                                                        |
| `AI_PROVIDER_ERROR` | 502         | The AI provider failed _and_ the deterministic fallback also failed (rare — the fallback is designed not to fail) |
| `INTERNAL_ERROR`    | 500         | Unexpected/unhandled error                                                                                        |

## Pagination Rules

- Query params: `page` (default 1), `limit` (default 10, max 100).
- Out-of-range `page` returns an empty `data` array with a `200`, not an error.
- `meta.totalPages = Math.ceil(total / limit)`.

## Field Validation Rules

- Resume upload: MIME type restricted to PDF/DOCX (checked by content sniffing, not just the client-supplied `Content-Type` or filename extension); size capped by `MAX_UPLOAD_SIZE_BYTES`.
- Interview setup: `targetRole` and `seniority` required; `jobDescription` optional, capped length.
- Answers: text required, capped length; `questionId` must reference a question that belongs to the interview.

## HTTP Status Codes

| Status  | Used for                                                                |
| ------- | ----------------------------------------------------------------------- |
| 200     | Successful GET/PATCH/POST that doesn't create a new resource            |
| 201     | Successful POST that creates a new resource (`/resumes`, `/interviews`) |
| 400     | Validation/bad request                                                  |
| 401     | Missing/invalid/expired auth cookie                                     |
| 403     | Authenticated but role not permitted                                    |
| 404     | Not found                                                               |
| 409     | Conflict (e.g. double-complete)                                         |
| 413     | Payload too large                                                       |
| 429     | Rate limited                                                            |
| 500/502 | Internal / upstream (AI provider) error                                 |

## CRUD Response Conventions

- Create → `201` + the created resource.
- Read (single) → `200` + the resource, or `404`.
- Read (list) → `200` + paginated envelope.
- Update → `200` + the updated resource.
- No delete endpoints in v1 (resumes/interviews/assessments are append-only history — nothing in the requirements calls for deletion).

## Versioning Strategy

`/api/v1` from day one. A breaking change ships as `/api/v2` behind a deprecation window on `/api/v1` — never a silent breaking change to an existing version.
