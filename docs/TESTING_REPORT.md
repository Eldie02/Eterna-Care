# EternaCare — Testing & Verification Report

**Test Date:** 2026-12-31  
**Environment:** Windows · XAMPP MariaDB 10.4 (`127.0.0.1:3306`, DB `eterna_care`) · Next.js 16.5.3 (`next start -p 3099`)  
**Active Provider:** `DATABASE_PROVIDER=mysql` (Firebase disconnected & not installed)

---

## 1. Static & Build Verification
| Check | Command | Result |
|---|---|---|
| Schema & Seed Apply | `npm run db:reset` | **PASS** — Generated `database/eterna_care.sql` (`63,124` bytes), applied 27 InnoDB tables, verified `IC-PN-2026-8821` (`36` rows = `₱90,000.00`, `₱31,500.00` paid) |
| TypeScript | `npx tsc --noEmit` | **PASS** — 0 errors |
| ESLint | `npm run lint` | **PASS** — 0 errors, 0 warnings in `app/`, `components/`, `lib/`, `types/`, `proxy.ts` (4 pre-existing unused-var warnings remain inside `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`) |
| Production Build | `npm run build` | **PASS** — 0 errors, 0 warnings; 45 routes + `Proxy (Middleware)` compiled cleanly with `cacheComponents: true` |
| Brand Palette Sweep | PowerShell `Select-String` for `\b(amber\|red)-` across `app/` & `components/` | **PASS** — 0 matches (`ZERO_NON_BRAND_COLORS`) |

---

## 2. Live MySQL & API Integration Tests (`tests/run-system-tests.mjs`)
Executed end-to-end against `http://127.0.0.1:3099` backed by live XAMPP MySQL:

| # | Test Suite Case | Verified Assertion | Result |
|---|---|---|---|
| 1 | Auth Failure & Route Guard | Invalid password returns `401`; unauthenticated `/portal` redirects `307 → /login` | **PASS** |
| 2 | 5-Actor Login & Server RBAC | All 5 actors (`ACT-01`–`ACT-05`) receive `HttpOnly` `ec_session`; `/api/auth/me` returns actor metadata; `ACT-01` calling `/api/users` returns `403` | **PASS** |
| 3 | Family Self-Registration | `POST /api/auth/register` hashes password (bcrypt cost-12), inserts `users` + `customers`, returns `201` | **PASS** |
| 4 | Modules A & B Cross-Actor Sync | `ACT-01` submits inquiry → `ACT-02` converts to case → P.D. 856 hold blocks premature advance (`409`) → permit verified (`200`) → stage advanced to `INTERMENT` → `ACT-01` reads updated stage | **PASS** |
| 5 | `UC-04` Pre-Need Enrollment | Enrolls `IC-PN-2026-9101` (`₱85,000.00`), verifies 36 MySQL installment rows sum strictly to `85000.00`, duplicate submit returns `409 ERR_DUP_CONTRACT_REF` | **PASS** |
| 6 | Module E Dynamic Installment & OR | Pays Installment `#12` (`₱3,500.00` via `QR_PH`), issues `EC-OR-2026-*`, updates balance to `₱55,000.00`, second attempt returns `409 ERR_DUPLICATE_PAYMENT` | **PASS** |
| 7 | `TC-07` Webhook HMAC Guard | Valid PayMongo HMAC returns `200`; tampered signature returns `401 ERR_INVALID_WEBHOOK_HMAC` and logs `SECURITY_WEBHOOK_HMAC_REJECTED` to `audit_logs` | **PASS** |
| 8 | `TC-08` Last-Unit Conflict | Two simultaneous `Promise.all` reservations on 1-unit `CSK-NAR-03` return `[201, 409]` with `ERR_LAST_UNIT_CONFLICT` and non-empty `alternatives[]` | **PASS** |
| 9 | `TC-09` Reason-Coded Adjustment | Missing reason returns `400`; `Transit Damage` (`-1`) updates `inventory.qty_on_hand` and records `stock_adjustments` | **PASS** |
| 10 | `TC-10` Partial Delivery & 503 Backoff | Partial delivery on `PO-2026-0095` sets `deliveryStatus = PARTIAL` and increments `GRV-GRN-01` stock; `simulateHttp503` notification records `RETRYING` with `30s → 120s` backoff on retry without duplicate rows | **PASS** |
| 11 | Documents & 5 CSV Reports | Multipart PDF upload (`POST /api/documents`) + authenticated download streams `%PDF`; `sales`, `aging`, `chapels`, `inventory`, and `audit` export `text/csv` | **PASS** |

Database was cleanly re-seeded with `npm run db:reset` after tests finished.
