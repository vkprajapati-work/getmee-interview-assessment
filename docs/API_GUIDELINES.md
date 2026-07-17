# API Guidelines

## URL Conventions

Plural nouns, versioned prefix, no trailing slash: `/api/v1/<resource>`. Sub-resources nest one level: `/api/v1/interviews/:id/answers`. `PATCH` for partial updates, never `PUT`.

## Endpoint Map

| Method | Path                              | Purpose                                                                               | Module (planned) |
| ------ | --------------------------------- | ------------------------------------------------------------------------------------- | ---------------- |
| GET    | `/api/v1/health`                  | Liveness/readiness probe                                                              | `health` (built) |
| POST   | `/api/v1/resumes`                 | Upload a resume, extract profile (skills/experience/summary)                          | `resumes`        |
| PATCH  | `/api/v1/resumes/:id`             | Edit the extracted profile before starting an interview                               | `resumes`        |
| POST   | `/api/v1/interviews`              | Create a personalised interview session (role, seniority, JD, resumeId → 5 questions) | `interviews`     |
| GET    | `/api/v1/interviews/:id`          | Load or resume an interview (questions + saved answers + position)                    | `interviews`     |
| POST   | `/api/v1/interviews/:id/answers`  | Save an answer — upsert by `(interviewId, questionId)`, safely idempotent             | `interviews`     |
| POST   | `/api/v1/interviews/:id/complete` | Complete the session, generate the assessment (guarded against double-submit)         | `interviews`     |
| GET    | `/api/v1/assessments/:id`         | Retrieve a completed assessment                                                       | `assessments`    |
| GET    | `/api/v1/assessments`             | Paginated history list for the current session                                        | `assessments`    |

All resource endpoints (everything except `/health`) are implicitly scoped to the caller's `sessionId` cookie — see [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) §8a. There is no way to fetch another session's data even with a guessed id.

## Idempotency

`POST /resumes` and `POST /interviews` create a new resource on every call and are not idempotent by shape (unlike `answers`, which upserts). Both accept an optional `Idempotency-Key` header (client-generated UUID); the service checks a short-TTL `{ sessionId, key } → response` cache before executing and replays the cached response verbatim on a repeated key instead of creating a second resource. Full rationale: [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) §8b.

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
