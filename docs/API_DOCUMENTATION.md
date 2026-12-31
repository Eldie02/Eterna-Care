# EternaCare — REST API Documentation

All API endpoints are implemented as Next.js 16 Route Handlers (`app/api/**`), execute strictly on the server against MySQL, and return consistent JSON:
- Success: `{ "ok": true, ... }`
- Error: `{ "ok": false, "code": "ERR_*", "error": "Human-readable message" }`

---

## Authentication & RBAC
| Method | Endpoint | Allowed Actors | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/login` | Public | Verifies bcrypt password, checks lockout & rate limit, creates `user_sessions` row, sets `HttpOnly` `ec_session` cookie |
| `POST` | `/api/auth/register` | Public | Registers `ACT-01` family account + `customers` profile with R.A. 10173 consent |
| `POST` | `/api/auth/logout` | Authenticated | Revokes DB session and clears `ec_session` cookie |
| `GET` | `/api/auth/me` | Authenticated | Returns active `user`, linked `customer`, and session expiry |
| `GET`, `POST` | `/api/users` | `ACT-05` | Lists all users & roles; provisions new user accounts |
| `PATCH` | `/api/users/[id]` | `ACT-05` | Activates/suspends users (revoking sessions on disable) or reassigns `actorCode` |
| `GET`, `PATCH` | `/api/roles` | `ACT-05` | Lists 5 roles and updates role permission lists |

## Customers, Inquiries & Funeral Operations (Modules A & B)
| Method | Endpoint | Allowed Actors | Purpose |
|---|---|---|---|
| `GET`, `POST` | `/api/customers` | Auth (`ACT-01` own only) / `ACT-02,03,05` | Customer directory search and walk-in registration |
| `GET`, `PATCH` | `/api/customers/[id]` | Auth (ownership checked for `ACT-01`) | Customer history (cases, contracts, payments, reservations) & profile update |
| `GET`, `POST` | `/api/inquiries` | `ACT-01,02,05` / Public+Auth | Family inquiry submission and operations inbox listing |
| `POST` | `/api/inquiries/[id]/convert` | `ACT-02,05` | Converts inquiry into an active `funeral_cases` record + 5 milestones |
| `GET` | `/api/packages` | Public | Lists active funeral service packages |
| `GET` | `/api/chapels` | Authenticated | Lists standardized 4 Mati chapels with live booking occupancy |
| `GET`, `PATCH` | `/api/staff` | `ACT-02,05` | Lists Directors, Licensed Embalmers, Hearse Drivers & updates availability |
| `GET`, `POST` | `/api/funeral-cases` | `ACT-01,02,03,05` / `ACT-02,05` | Lists cases (`ACT-01` scoped to own) and creates new cases |
| `GET`, `PATCH` | `/api/funeral-cases/[id]` | `ACT-01,02,03,05` / `ACT-02,05` | Actions: `VERIFY_PD856`, `ASSIGN_RESOURCES` (conflict-checked, `409` on hold/overlap), `ADVANCE_STAGE` (5-stage stepper) |

## Pre-Need, Payments & Official Receipts (Modules C & E)
| Method | Endpoint | Allowed Actors | Purpose |
|---|---|---|---|
| `GET`, `POST` | `/api/pre-need` | `ACT-01,02,03,05` / `ACT-02,03,05` | Lists contracts (+ `?includeInstallments=true`); **`UC-04`** enrolls 36-month schedule (`409 ERR_DUP_CONTRACT_REF` on duplicate `IC-PN-*`) |
| `GET`, `PATCH` | `/api/pre-need/[id]` | `ACT-01,02,03,05` | Fetches contract + 36 installments; toggles T-5 reminders or attaches agreement document |
| `GET`, `POST` | `/api/payments` | `ACT-01,02,03,05` / `ACT-01,03,05` | Lists payments; `POST` handles `INSTALLMENT_CHECKOUT` (`409 ERR_DUPLICATE_PAYMENT` if already paid) and `DIRECT_POS` walk-in receipts |
| `PATCH` | `/api/payments/[id]` | `ACT-03,05` | Marks payment `VERIFIED` or `VOIDED` |
| `POST` | `/api/payments/sync-xero` | `ACT-03,05` | Posts simulated Xero v2.0 journal entries for pending verified payments |
| `GET` | `/api/receipts/[id]` | `ACT-01,02,03,05` | Fetches Official Receipt by numeric ID or `EC-OR-*` number for 80mm printing |

## Memorial Products, Inventory & Procurement (Modules D, F & G)
| Method | Endpoint | Allowed Actors | Purpose |
|---|---|---|---|
| `GET`, `POST` | `/api/products` | Public / `ACT-04,05` | Lists live catalog with `qtyAvailable`; creates new memorial SKUs |
| `GET`, `POST` | `/api/reservations` | `ACT-01,02,04,05` | **`TC-08`**: Transactional reservation hold with `FOR UPDATE` lock; returns `409 ERR_LAST_UNIT_CONFLICT` + `alternatives[]` when last unit is taken |
| `GET`, `POST` | `/api/inventory/adjustments` | `ACT-04,05` | **`TC-09`**: Movement history and mandatory `reasonCode` stock adjustments (`400 ERR_REASON_REQUIRED` if omitted) |
| `GET`, `POST` | `/api/suppliers` | `ACT-04,05` | Supplier directory & registration |
| `POST` | `/api/suppliers/import-csv` | `ACT-04,05` | Structured CSV import (`sku,item_description,ordered_qty,unit_cost`) creating a PO |
| `GET`, `POST` | `/api/purchase-orders` | `ACT-04,05` | Lists POs with line items and creates new POs |
| `PATCH` | `/api/purchase-orders/[id]` | `ACT-04,05` | Approves, holds, or rejects PO (`APPROVED` transitions delivery status to `SENT`) |
| `GET`, `POST` | `/api/deliveries` | `ACT-04,05` | **`TC-10`**: Records partial/full delivery, increments `inventory.qty_on_hand`, sets `PARTIAL` or `DELIVERED` |

## Documents, Notifications, Webhooks, Reports & Audit (Modules H & I)
| Method | Endpoint | Allowed Actors | Purpose |
|---|---|---|---|
| `GET`, `POST` | `/api/documents` | Authenticated | Lists metadata; validates & uploads PDF/PNG/JPG (`<= 5 MB`, magic-byte check) outside `public/` |
| `GET` | `/api/documents/[id]` | Authenticated (ownership checked) | Authenticated binary file stream (`attachment` or `?inline=true`) |
| `GET`, `POST` | `/api/notifications` | Auth / `ACT-02..05` | Lists outbox; dispatches simulated SMS/Email/In-App, runs `RUN_T5_REMINDERS`, or triggers `simulateHttp503` (**`TC-10`**) |
| `POST` | `/api/notifications/[id]/retry` | `ACT-02,05` | Manual resend or next **`TC-10`** HTTP `503` exponential backoff attempt (`30s → 120s → 480s → 1920s`) |
| `PATCH` | `/api/notifications/[id]/read` | Authenticated | Marks notification as read in Family Notification Drawer |
| `GET`, `POST` | `/api/integrations/webhooks/paymongo` | `ACT-05` / Webhook caller | **`TC-07`**: Timing-safe HMAC-SHA256 verification; returns `401 ERR_INVALID_WEBHOOK_HMAC` and logs security audit event on invalid signature |
| `GET` | `/api/reports/[type]` | Role-scoped (`sales`, `aging`, `chapels`, `inventory`, `audit`) | Returns JSON summary + rows, or downloadable RFC 4180 CSV with `?format=csv` |
| `GET` | `/api/audit-logs` | `ACT-05` | Queryable R.A. 10173 audit trail |
