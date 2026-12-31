# EternaCare — Database Documentation & Local XAMPP Setup

**Active Stage 1 Provider:** `DATABASE_PROVIDER=mysql` (XAMPP MariaDB / MySQL 10.4+)  
**Database Name:** `eterna_care` (InnoDB, `utf8mb4_unicode_ci`)  
**Normalization:** Third Normal Form (3NF) across **27 relational tables**.

---

## 1. Local XAMPP Setup & phpMyAdmin Import

1. Open **XAMPP Control Panel** and start **MySQL** (port `3306`).
2. Copy `.env.example` to `.env.local` and verify local credentials:
   ```env
   DATABASE_PROVIDER=mysql
   MYSQL_HOST=127.0.0.1
   MYSQL_PORT=3306
   MYSQL_USER=root
   MYSQL_PASSWORD=
   MYSQL_DATABASE=eterna_care
   ```
3. Initialize & seed the database using either method:
   - **Automated CLI (Recommended):**
     ```powershell
     npm run db:reset
     ```
     Runs `database/apply-db.mjs`, which combines `database/migrations/001_initial_schema.sql` and `database/seeds/001_seed_demo_data.sql` into `database/eterna_care.sql`, generates the sample PDF under `storage/uploads/`, and executes the full schema + seed against XAMPP MySQL.
   - **Manual phpMyAdmin Import:**
     Open `http://localhost/phpmyadmin`, select **Import**, upload `database/eterna_care.sql`, and click **Go**.
4. Start the application:
   ```powershell
   npm install
   npm run dev
   ```
   Open `http://localhost:3000`.

### Seeded Accounts (Password: `EternaCare@2026`)
| Actor | Role | Email | Default Workspace |
|---|---|---|---|
| `ACT-01` | Bereaved Family / Client | `maria.santos@example.com` | `/portal` |
| `ACT-02` | Funeral Operations | `director@mccfuneral.ph`, `intake@mccfuneral.ph` | `/workspace/operations` |
| `ACT-03` | Finance & Cashier | `cashier@mccfuneral.ph` | `/workspace/finance` |
| `ACT-04` | Inventory & Procurement | `inventory@mccfuneral.ph` | `/workspace/inventory` |
| `ACT-05` | Admin & Integrations | `gm@mccfuneral.ph` | `/workspace/admin` |

---

## 2. 27-Table Normalized 3NF Schema Overview

| Domain | Tables | Key Integrity & Concurrency Controls |
|---|---|---|
| **Auth & RBAC** | `roles`, `users`, `user_sessions` | `uk_roles_actor_code`, `uk_users_email`, bcrypt cost-12 hashes, lockout tracking (`failed_login_count`, `locked_until`), revocable server sessions |
| **Customers & Inquiries (Module A)** | `customers`, `customer_inquiries` | `uk_customers_user_id`, R.A. 10173 `dpa_consent_at`, inquiry-to-case foreign key (`converted_case_id`) |
| **Funeral Operations (Module B)** | `funeral_packages`, `chapel_facilities`, `staff_members`, `funeral_cases`, `funeral_case_milestones` | Standardized 4 Mati chapels (`CHP-A`–`CHP-D`), P.D. 856 verification flags, overlap lock on `(chapel_id, viewing_start, viewing_end)`, 5-stage stepper (`uk_case_milestone_step`) |
| **Documents** | `documents` | Metadata for files stored outside `public/` (`./storage/uploads`), provider tag (`local` / `firebase`) |
| **Pre-Need (Module C / UC-04)** | `pre_need_contracts`, `pre_need_installments` | `uk_pre_need_contract_number` (`IC-PN-*` returns `ERR_DUP_CONTRACT_REF`), `uk_contract_installment_no`, centavo-exact 36-month sum matching `contract_price` |
| **Payments & ORs (Module E)** | `payments`, `official_receipts` | `uk_payments_idempotency`, `uk_payments_installment_once` (prevents duplicate installment payment), `DECIMAL(12,2)` monetary columns, sequential `EC-OR-2026-*` |
| **Memorials & Inventory (Modules D & F)** | `memorial_products`, `inventory`, `product_reservations`, `stock_adjustments` | **`TC-08`**: `SELECT ... FROM inventory WHERE product_id = ? FOR UPDATE` prevents overselling the final unit; **`TC-09`**: mandatory `reason_code` ENUM on adjustments |
| **Procurement (Module G)** | `suppliers`, `purchase_orders`, `purchase_order_items`, `supplier_deliveries` | **`TC-10`**: transactional delivery receipt validates `received_qty <= ordered_qty`, sets `PARTIAL` vs `DELIVERED`, and increments `inventory.qty_on_hand` |
| **Notifications & Audit (Modules H & I)** | `notifications`, `notification_attempts`, `webhook_events`, `audit_logs` | `uk_notifications_dedupe` prevents duplicate dispatches; persistent HTTP `503` exponential backoff (`30s → 120s → 480s → 1920s`); immutable `audit_logs` & **`TC-07`** `webhook_events` |

---

## 3. Repository Abstraction & Provider Selection
All SQL queries are isolated inside `lib/db/providers/mysql/*` implementing the 13 domain interfaces in `lib/db/interfaces/repositories.ts`. `lib/db/database-provider.ts` resolves `DATABASE_PROVIDER`:
- `"mysql"` → returns the singleton MySQL repository bundle.
- `"firebase"` → throws `UnimplementedDatabaseProviderError` until Stage 2 implementation.
- Any other value → throws `InvalidDatabaseProviderError` (never falls back to mock data).
