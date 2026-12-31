# EternaCare — Security & Compliance Documentation

## 1. Authentication & Session Architecture
- **Password Hashing:** `bcryptjs` with work factor `12` (`lib/auth/password.ts`). Plaintext passwords are never logged or stored.
- **Database-Backed Sessions:** Successful login inserts a cryptographically random 64-hex `session_id` into MySQL `user_sessions` with role-based expiry (`12h` for staff, `24h` for family accounts) and sets an `HttpOnly`, `SameSite=Lax` (`Secure` in production) cookie named `ec_session`. No auth tokens are stored in `localStorage`.
- **Two-Layer Verification:**
  1. `proxy.ts` (Next.js 16 edge/proxy guard) validates the HMAC-SHA256 signature and expiration of `ec_session` via Web Crypto (`crypto.subtle`) and enforces actor-to-route access before rendering `/portal/*` or `/workspace/*`.
  2. Every protected API Route Handler calls `requireApiAuth()` (`lib/auth/auth-service.ts`), verifying the session against MySQL (`revoked_at IS NULL`, `expires_at > NOW()`, `users.is_active = 1`) and enforcing server-side `allowedActors` and object ownership (`ACT-01` scoped strictly to `session.customerId`).
- **Brute-Force Protection:** Failed logins increment `users.failed_login_count` and trigger a 15-minute `locked_until` account lockout at 5 consecutive failures, combined with an IP+email sliding-window rate limiter (`12` attempts / `10 min`). *(Known Stage 1 shortcut: the IP bucket is in-memory per Node process; upgrade to Redis or a shared MySQL table before horizontal scaling.)*

## 2. Database & Transaction Security
- **100% Parameterized SQL:** Every query in `lib/db/providers/mysql/*` uses `mysql2/promise` prepared parameters (`?`), eliminating SQL injection vectors.
- **ACID Concurrency Controls:** Critical financial, inventory, and enrollment writes execute inside `withMysqlTransaction(...)` with `SELECT ... FOR UPDATE` row locks (`TC-08` last-unit reservations, `UC-04` duplicate `IC-PN-*` rejection, `TC-09` stock adjustments, `TC-10` partial deliveries, and installment payments with `uk_payments_installment_once`).
- **Safe Error Handling:** `handleApiError()` maps domain and database constraint errors (`ER_DUP_ENTRY`, `ERR_DUP_CONTRACT_REF`, `ERR_DUPLICATE_PAYMENT`, `ERR_REASON_REQUIRED`) to clean HTTP `400`/`409` JSON payloads without leaking stack traces or MySQL credentials.

## 3. Document Upload & Storage Security
- **Outside Public Web Root:** Uploaded files are written to `./storage/uploads` (gitignored, inaccessible via static URLs) and streamed exclusively through authenticated `GET /api/documents/[id]` with ownership checks.
- **Strict File Validation (`lib/storage/storage-provider.ts`):** Enforces allowed extensions (`.pdf`, `.png`, `.jpg`, `.jpeg`), MIME types, `5 MB` size cap, magic-byte file signature inspection (`%PDF`, PNG, JPEG headers), path-traversal guards, and UUID-prefixed filenames.

## 4. Webhook HMAC Integrity (`TC-07`)
- `PAYMONGO_WEBHOOK_SECRET` exists strictly in server environment variables (never `NEXT_PUBLIC_*`).
- `verifyPaymongoSignatureHeader()` computes `HMAC-SHA256(timestamp + "." + rawBody, secret)` and compares digests using `crypto.timingSafeEqual`.
- Tampered or missing signatures return **HTTP 401** (`ERR_INVALID_WEBHOOK_HMAC`), persist the rejected event in `webhook_events`, and append `SECURITY_WEBHOOK_HMAC_REJECTED` to `audit_logs`.

## 5. Philippine Statutory Alignment
- **R.A. 10173 (Data Privacy Act of 2012):** Explicit registration consent (`dpa_consent_at`), least-privilege 5-actor RBAC, and immutable `audit_logs` tracking logins, profile edits, permit clearances, financial postings, and security rejections.
- **P.D. 856 (Sanitation Code):** Server-enforced permit gate blocking chapel assignment (`ERR_PD856_HOLD`) and stage progression beyond `INTAKE` until `death_cert_ref` is verified.
- **R.A. 9829 (Pre-Need Code):** EternaCare manages administrative service agreements and installment schedules linked to IC-authorized providers; it does not operate as an underwriter or investment platform.
