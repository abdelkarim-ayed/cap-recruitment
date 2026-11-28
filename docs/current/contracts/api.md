# Identity API and contract index

Backend first. This document is the frontend handoff; distinguish implemented endpoints from planned ones. No browser/screenshot testing.

## Where to read
- **This file:** supported endpoints, exact payload examples, and HTTP behavior.
- **[`openapi.json`](openapi.json):** OpenAPI 3.1 for the implemented client-facing surface; import into an API client/viewer if desired. No Swagger server/UI is installed.
- **[`vacancy-api.md`](vacancy-api.md):** implemented vacancy payloads, supported field/task arguments, transitions, and permissions.
- **[`interview-api.md`](interview-api.md)** / **[`interview-openapi.json`](interview-openapi.json)**: implemented pipeline, agenda, assessment, internal decisions and inbox; external path references included in openapi.json.
- **[Backend checks](../guides/backend-test.md):** runnable curl/integration checks.
- **[Integration testing](../guides/integration-testing.md)** and **[architecture](../architecture.md):** protocol seams, current responsibilities and data movement.

Examples below use fake IDs/tokens. Base URL: `http://localhost:3000/api`. Bodies are JSON; timestamps are ISO-8601 strings. Treat IDs as opaque strings. This is the supported handoff surface, not an exhaustive inventory of every inherited Better Auth endpoint.

## Implemented: identity and access
Better Auth owns codes, verification, session cookies, expiry, logout, and auth rate limiting. Nest's small guard asks Better Auth for a session and checks application roles. No custom JWT/signature implementation or third-party Nest auth adapter required.

Auth lives at `/api/auth`; application endpoints live at `/api`.

| Endpoint | Access | Behavior |
| --- | --- | --- |
| POST `/api/auth/sign-up/email` | Public | `{email,password,name}` creates candidate only; sends verification code, no session |
| POST `/api/auth/sign-in/email` | Public | `{email,password}` signs in verified account; role loaded from database |
| POST `/api/auth/email-otp/verify-email` | Public | `{email,otp}` verifies email ownership; no automatic session |
| POST `/api/auth/email-otp/request-password-reset` | Public | `{email}` sends reset code if eligible; generic acknowledgement |
| POST `/api/auth/email-otp/reset-password` | Public | `{email,otp,password}` saves new password and revokes sessions |
| POST `/api/auth/email-otp/send-verification-otp` | Public | `{email,type}` supports email-verification, forget-password and legacy sign-in; never returns code |
| POST `/api/auth/sign-in/email-otp` | Public | `{email, otp, name?}` verifies code and creates/reuses candidate account; sets session cookie |
| POST `/api/auth/sign-out` | Cookie if present | Send `{}`; clears cookie and invalidates session. Also succeeds without a session |
| GET `/api/auth/get-session` | Cookie if present | Library session/user object, or HTTP 200 with JSON `null` when signed out |
| GET `/api/auth/ok` | Public | Auth handler liveness: `{ok: true}` |
| GET `/api/me` | Session | `{user: {id, email, name, role}}`; no session token exposed |
| GET `/api/staff/access` | Admin/recruiter/interviewer | Confirms staff access; temporary handoff/smoke endpoint, not staff management |
| GET `/api/admin/jev/status` | Admin | `{configured: boolean}` only. No key, length, fingerprint, PID, revision, instance ID or provider data |
| POST `/api/admin/jev/key` | Admin | Body `{key}`; replaces the RAM-only credential of the running backend. 204, empty body. Session and trusted Origin required; no key in logs or responses |
| GET `/api/health` | Public | Liveness and agreed stage vocabulary |
| GET `/api/health/ready` | Public | Database/Redis readiness; 503 when unavailable, no credentials/errors exposed |

Roles: admin/recruiter/interviewer/candidate; signup cannot set role. Staff provisioning remains local operator-only. Vacancy owner checks, candidate read-own, admin/recruiter read-all applications/review and assigned-interviewer scoped interview/application/document routes are implemented. Generic HR application/review routes remain interviewer-denied.

## Implemented request and response shapes

### Password accounts (current UI)
Passwords: 12–128 characters on signup/reset, hashed by Better Auth. Public signup cannot set a role; duplicate signup never replaces an existing password/role. Signup sends an email-verification code and returns 200 without a session. Verify via email-otp/verify-email, then sign-in/email sets the same HTTP-only session cookie as legacy OTP login. Unverified password login is 403; invalid credentials 401. Staff creation remains operator-local (staff:provision); seeded demo accounts are trusted synthetic identities only. Reset code flow can establish a password on an older OTP-only account, verifies ownership and revokes sessions. Password sign-in limit: ten requests/socket peer/path/60s; code endpoints retain their tighter limits. No client-side password persistence. See candidate-access.md.

### Request a code
`POST /auth/email-otp/send-verification-otp`
```json
{"email":"candidate@example.test","type":"sign-in"}
```
Both fields are required. Supported types: `email-verification`, `forget-password`, legacy `sign-in`. Success **200**:
```json
{"success":true}
```
The code is never included in this response. SMTP mode sends mail (local Mailpit by default); development file mode only captures it privately. A 200 acknowledges the library request, not guaranteed delivery. Both use the same real code/session verification.

### Verify code / sign in
`POST /auth/sign-in/email-otp`
```json
{"email":"candidate@example.test","otp":"123456","name":"Demo Candidate"}
```
`email` and `otp` are required. `name` is optional and only initializes a new account; omitting it can create an empty name. The library also accepts an optional `image` string; our UI does not need it. Do not send `role`: it is not client-writable.

Success **200** sets the HTTP-only session cookie and returns:
```json
{
  "token":"EXAMPLE_ONLY_NOT_A_REAL_TOKEN",
  "user":{
    "id":"example-user-id",
    "email":"candidate@example.test",
    "name":"Demo Candidate",
    "emailVerified":true,
    "image":null,
    "createdAt":"2026-10-09T12:00:00.000Z",
    "updatedAt":"2026-10-09T12:00:00.000Z",
    "role":"candidate"
  }
}
```
`image` may be null/absent. The library's opaque `token` is sensitive, not a JWT for our frontend to manage. Use cookies; do not store/log the token or put it into URLs.

### Current application actor
`GET /me` has no body/query parameters. Success **200**:
```json
{"user":{"id":"example-user-id","email":"candidate@example.test","name":"Demo Candidate","role":"candidate"}}
```
This is the preferred small application identity response. Unlike the library login/session responses, it contains no token or timestamp metadata.

`GET /staff/access` returns the **same shape**, but only for admin/recruiter/interviewer. It is an access check, not a staff directory. Candidate gets 403; missing/invalid session gets 401.

### Library session lookup
`GET /auth/get-session` returns **200** with `null` when signed out. When signed in:
```json
{
  "session":{
    "id":"example-session-id",
    "userId":"example-user-id",
    "token":"EXAMPLE_ONLY_NOT_A_REAL_TOKEN",
    "expiresAt":"2026-10-16T12:00:00.000Z",
    "createdAt":"2026-10-09T12:00:00.000Z",
    "updatedAt":"2026-10-09T12:00:00.000Z",
    "ipAddress":"127.0.0.1",
    "userAgent":null
  },
  "user":{
    "id":"example-user-id",
    "email":"candidate@example.test",
    "name":"Demo Candidate",
    "emailVerified":true,
    "createdAt":"2026-10-09T12:00:00.000Z",
    "updatedAt":"2026-10-09T12:00:00.000Z",
    "role":"candidate"
  }
}
```
`ipAddress`/`userAgent` may be null/absent. Better Auth's client SDK uses this route; an ordinary application screen can use `/me` instead. These responses contain sensitive session material: do not log them.

### Sign out
`POST /auth/sign-out` with body `{}` and the current cookie. Success **200**:
```json
{"success":true}
```
Cookie-clearing headers are returned. It also succeeds without a valid session; it is not a route protected by our Nest role guard.

### Auth handler liveness
`GET /auth/ok`, no body/query, **200**:
```json
{"ok":true}
```
This checks the auth handler, not database/Redis readiness.

### Health
`GET /health`, no body/query, **200**:
```json
{"status":"ok","service":"recruitment-api","applicationStages":["received","review_ready","preselected","interview","offer","hired","not_selected"]}
```
`GET /health/ready`, **200** when both dependencies respond:
```json
{"status":"ready","database":"ok","redis":"ok"}
```
Dependency failure is **503** with the actual dependency statuses (no `status` field):
```json
{"database":"unavailable","redis":"ok"}
```
These health routes do not create or change recruitment records.

## Errors and frontend handling

| Status | Scope | Meaning / example |
| --- | --- | --- |
| 400 | Auth | Invalid/used code: `{"code":"INVALID_OTP","message":"Invalid OTP"}`; expired code uses `OTP_EXPIRED` |
| 400 | Code request | Unsupported type: `{"code":"UNSUPPORTED_OTP_TYPE","message":"Unsupported verification type."}` |
| 401 | `/me`, `/staff/access` | `{"message":"Sign in to continue.","error":"Unauthorized","statusCode":401}` |
| 403 | Staff access | `{"message":"This action requires a different role.","error":"Forbidden","statusCode":403}` |
| 403 | OTP verification | `TOO_MANY_ATTEMPTS` after the configured verification attempt limit; auth origin checks can also return 403 |
| 413 | Auth body >32 KiB | `{"code":"BODY_TOO_LARGE","message":"Request body is too large."}`; includes chunked requests |
| 429 | Auth | Library rate limit; body can contain only `message`. Current library sends `X-Retry-After` (seconds), not standard `Retry-After` |
| 500 | Unexpected failure | Do not interpret as bad code, rejection, or success; show retry/unavailable state |
| 503 | Readiness | Dependency-status object shown above |

Code verification attempts and HTTP rate limits are different controls. The email-OTP plugin allows three requests per socket peer/path in sixty seconds for both code-send and email-code sign-in; it overrides the library's generic sign-in rule. Other auth paths default to 100 per sixty seconds unless a more specific library rule applies. Frontend should handle actual 429 responses rather than maintaining a guessed independent counter. The retry header is readable through the same-origin proxy; direct cross-origin browser calls currently cannot read it because CORS does not expose it.

Auth errors usually include `{code, message}`; rate-limit errors may have only `message`. Inspect HTTP status first. Nest endpoints return standard Nest error responses with HTTP 401/403. Frontend must not assume both have identical envelopes.

## Session/origin contract
- Frontend uses `/api` through the Vite same-origin proxy, or sends cookies with `credentials: "include"` for direct cross-origin calls.
- Trusted web origin defaults to `http://localhost:5173`; configure WEB_ORIGIN for a different host/tunnel. Origin checks remain enabled.
- Codes expire after five minutes, have three verification attempts, and are hashed in storage. Used codes cannot sign in again.
- Sessions expire after seven days without rolling refresh; signing in again creates a fresh session. This avoids renewing database expiry without forwarding cookie updates through the role guard.
- Auth bodies are capped at 32 KiB; general JSON at 256 KiB. Multipart intake has a separate guarded path: 10 MiB/file, 25 MiB combined, 256 KiB answers. See [`application-api.md`](application-api.md).
- Code-send HTTP success means the library accepted the request, not proof of delivery: Better Auth logs callback failures without necessarily failing the HTTP response. Local smoke checks verify actual Mailpit delivery; production mail failure visibility is later work. Supported OTP purposes are verification, password reset and legacy sign-in, as listed above.
- MailSender isolates delivery: SMTP defaults to local Mailpit; optional file capture needs no SMTP. Tests can inject memory capture. Production rejects development file capture/AI fixtures, and no auth-bypass endpoint was added. See [integration testing](../guides/integration-testing.md). Production mail credentials/provider are not configured.
- Role cache is disabled so server-side changes are read from the database.
- Rate limiting takes the socket peer address, via an internal overwritten header. Behind Vite or an SSH proxy users may share a bucket; trusted reverse-proxy client-IP handling is deployment work. Never trust arbitrary forwarded headers.
- The API defaults to binding localhost; API_HOST can be explicitly changed for a deliberate deployment configuration.

## Vacancy handoff and remaining modules
Explicit processing/local command plus optional shared review and ungated CSV are implemented: [`processing-review-api.md`](processing-review-api.md). Native PDF parsing and guarded Jev extraction run for the approved new-synthetic cohort; defaults stay disabled elsewhere and extraction quality is not validated. Admin/recruiter GET/PATCH application review and GET vacancy export. Candidate/interviewer denied; candidate answers/files immutable. Processing does not run in submission HTTP or select candidates.
Vacancy routes are now implemented: POST/GET `/api/vacancies`, GET/PATCH `/api/vacancies/:id`, POST publish/close actions, and GET public vacancy list/detail. See [`vacancy-api.md`](vacancy-api.md). Admin/recruiter read/create; owner alone mutates. Cookie-authenticated application writes require trusted Origin (WEB_ORIGIN or BETTER_AUTH_URL origin); missing/untrusted Origin returns 403. Public reads require no session. Definition configuration is not task execution.

Application submission/list/detail/private downloads are implemented in [`application-api.md`](application-api.md). All admin/recruiter staff read; candidates read own only; answers/files locked for everyone. No profile CV or public file URLs.

Interviews/decisions: bounded pipeline/agenda/assignment/final notes/score/Pass-Fail, preselection and owner decisions are implemented; see [interview contract](interview-api.md). No fixed interview-number application stages.

Source-level additions: [screening CSV/closure/notices](screening-api.md) (migration 007 pending) and [publication-time interview-plan validation/freeze](vacancy-api.md#publishclose). Unimplemented: full candidate progress/effects, continuous extraction scheduling, extended task catalog, business email/calendar and analytics. Source implementation is not deployment/integration evidence; further directions are in [plan](../../plan/README.md).

Module names describe business boundaries, not microservices. Shared migrations/interfaces have one owner; independent work can follow a written endpoint contract.

Manual frontend scenarios: [demo guide](../guides/demo-guide.md). Static OpenAPI gaps (per-skill/live-provenance extensions) are listed in [status](../status.md#contract-gaps). The health vocabulary includes `review_ready` as an accepted value; no current workflow writes that stage.
