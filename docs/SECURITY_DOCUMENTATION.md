# EternaCare — Security & Compliance Documentation

## 1. Authentication & Session Architecture (Firebase Auth + Supabase Sessions)
- **Identity Provider (Firebase Authentication):** Primary credential verification (`signInWithEmailAndPassword`), public family sign-up (`createUserWithEmailAndPassword`), and self-service password resets (`sendPasswordResetEmail`) are handled by Firebase Authentication via `lib/firebase/client.ts` (using public `NEXT_PUBLIC_FIREBASE_*` keys only).
- **Server-Side ID Token Verification (`lib/firebase/admin.ts`):** `POST /api/auth/login` and `POST /api/auth/register` verify incoming Firebase ID tokens server-side with `adminAuth.verifyIdToken(idToken, true)` (with revocation checking enabled), look up or link `public.users.firebase_uid`, enforce `users.is_active` and account lockouts, and synchronize role custom claims `{ actorCode }` (never relying on client-controlled `user_metadata`).
- **Role Safety on Public Registration:** `POST /api/auth/register` ignores any client-submitted role and unconditionally assigns `ACT-01` (Bereaved Family Portal) in both Supabase `public.users` and Firebase custom claims. Admin user provisioning (`POST /api/users`, `PATCH /api/users/[id]`) is restricted to `ACT-05` and mirrors account creation, disable/enable state, refresh-token revocation, and `{ actorCode }` custom claims into Firebase Auth.
- **Database-Backed Sessions (`ec_session`):** Verified logins insert a cryptographically random 64-hex `session_id` into Supabase `public.user_sessions` with role-based expiry (`12h` for staff, `24h` for family accounts) and issue an `HttpOnly`, `SameSite=Lax` (`Secure` in production) HMAC-SHA256 signed cookie named `ec_session`. No auth session tokens are stored in `localStorage`. Sign-out (`POST /api/auth/logout`) revokes the `user_sessions` row, calls `adminAuth.revokeRefreshTokens(firebaseUid)` (best-effort), clears `ec_session`, and signs out the Firebase Web SDK client.
- **Two-Layer Verification:**
  1. `proxy.ts` (Next.js 16 proxy guard) validates the HMAC-SHA256 signature and expiration of `ec_session` via Web Crypto (`crypto.subtle`) and enforces actor-to-route access before rendering `/portal/*` or `/workspace/*`.
  2. Every protected API Route Handler calls `requireApiAuth()` (`lib/auth/auth-service.ts`), verifying the session against Supabase PostgreSQL (`revoked_at IS NULL`, `expires_at > NOW()`, `users.is_active = TRUE`) and enforcing server-side `allowedActors` and object ownership (`ACT-01` scoped strictly to `session.customerId`).
- **Brute-Force & Abuse Protection:**
  - `POST /api/auth/login`: per-`ip:email` (`12` failed attempts / `10 min`, cleared on login success) and per-`ip` (`25` failed attempts / `10 min`) returning HTTP `429` (`ERR_RATE_LIMITED`) with `Retry-After` header, paired with 15-minute `locked_until` lockouts after 5 consecutive failures.
  - `POST /api/auth/register`: per-`ip` (`5` attempts / `15 min`, counting all attempts) returning HTTP `429` (`ERR_RATE_LIMITED`) with `Retry-After`.
  - *(Known deployment note: the in-memory sliding-window bucket in `lib/auth/auth-service.ts` is per Node/Cloud Run instance; upgrade to Redis or a shared Postgres table when scaling past a single instance.)*

## 2. Database & Transaction Security
- **100% Parameterized SQL:** Every query in `lib/db/providers/postgres/*` (active Supabase PostgreSQL provider) and `lib/db/providers/mysql/*` (local fallback) uses bound parameters (`$1..$n` / `?`), preventing SQL injection.
- **ACID Concurrency Controls:** Critical financial, inventory, and enrollment writes execute inside `withPgTransaction(...)` with `SELECT ... FOR UPDATE` row locks (`TC-08` last-unit reservations, `UC-04` duplicate `IC-PN-*` rejection, `TC-09` stock adjustments, `TC-10` partial deliveries, and installment payments with `uk_payments_installment_once`).
- **Row-Level Security (RLS) & Least Privilege:** All 27 Supabase tables have RLS enabled (`database/supabase/001_initial_schema.sql`), blocking anonymous PostgREST access while the Next.js server connects strictly through server-only `DATABASE_URL` over TLS.
- **Safe Error Handling:** `handleApiError()` rethrows Next.js `NEXT_*` internal digests for `cacheComponents: true` compliance and maps domain/database/config errors (`ERR_DUP_CONTRACT_REF`, `ERR_DUPLICATE_PAYMENT`, `ERR_REASON_REQUIRED`, `ERR_FIREBASE_ADMIN_NOT_CONFIGURED`) to clean HTTP JSON payloads without leaking stack traces or credentials.

## 3. Document Upload & Storage Security
- **Private Cloud Bucket on App Hosting:** Because Firebase App Hosting (Cloud Run) disks are ephemeral, production deployments run with `STORAGE_PROVIDER=supabase`, storing agreements in the private `eternacare-documents` bucket via server-only `SUPABASE_SERVICE_ROLE_KEY`. Files are never publicly listed and are streamed exclusively through authenticated `GET /api/documents/[id]` with ownership checks.
- **Strict File Validation (`lib/storage/storage-provider.ts`):** Enforces allowed extensions (`.pdf`, `.png`, `.jpg`, `.jpeg`), MIME types, `5 MB` size cap, magic-byte file signature inspection (`%PDF`, PNG, JPEG headers), path-traversal guards, and UUID-prefixed filenames.

## 4. Vercel Hosting & Secret Isolation
- Deployment on Vercel separates public client variables (`NEXT_PUBLIC_FIREBASE_*`) from server-only encrypted Environment Variables (`DATABASE_URL`, `AUTH_SESSION_SECRET`, `PAYMONGO_WEBHOOK_SECRET`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).
- `.env.local` and any service-account `.pem`/`.json` files are excluded from version control via `.gitignore`.

## 5. Webhook HMAC Integrity (`TC-07`)
- `PAYMONGO_WEBHOOK_SECRET` exists strictly in server environment variables / Cloud Secret Manager (never `NEXT_PUBLIC_*`).
- `verifyPaymongoSignatureHeader()` computes `HMAC-SHA256(timestamp + "." + rawBody, secret)` and compares digests using `crypto.timingSafeEqual`.
- Tampered or missing signatures return **HTTP 401** (`ERR_INVALID_WEBHOOK_HMAC`), persist the rejected event in `webhook_events`, and append `SECURITY_WEBHOOK_HMAC_REJECTED` to `audit_logs`.

## 6. Philippine Statutory Alignment
- **R.A. 10173 (Data Privacy Act of 2012):** Explicit registration consent (`dpa_consent_at`), least-privilege 5-actor RBAC, and immutable `audit_logs` tracking logins, profile edits, permit clearances, financial postings, and security rejections.
- **P.D. 856 (Sanitation Code):** Server-enforced permit gate blocking chapel assignment (`ERR_PD856_HOLD`) and stage progression beyond `INTAKE` until `death_cert_ref` is verified.
- **R.A. 9829 (Pre-Need Code):** EternaCare manages administrative service agreements and installment schedules linked to IC-authorized providers; it does not operate as an underwriter or investment platform.
