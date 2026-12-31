# EternaCare — Implementation Plan & Status Ledger

**System:** EternaCare – Funeral Service and Memorial Management System (MCC Funeral Corporation, Mati City)  
**Active Database (Stage 1):** Local XAMPP MySQL (`DATABASE_PROVIDER=mysql`, `eterna_care`)  
**Future Production Target (Stage 2):** Firebase Firestore, Firebase Authentication, Firebase Storage (uninitialized in Stage 1; abstracted via 13 repository interfaces and `StorageProvider`).

## Phase Completion Summary

| Phase | Scope | Status | Key Deliverables |
|---|---|---|---|
| **Phase 1** | Foundation, MySQL Schema, Repositories, Auth & RBAC | **Done** | 27-table 3NF schema (`database/migrations/001_initial_schema.sql`), seeds (`001_seed_demo_data.sql`), phpMyAdmin `database/eterna_care.sql`, `lib/db/interfaces/repositories.ts`, 13 MySQL repositories, `database-provider.ts`, `LocalDiskStorageProvider`, `bcryptjs` + `user_sessions` + `proxy.ts` RBAC |
| **Phase 2** | Customer & Funeral Operations (`ACT-01` & `ACT-02`) | **Done** | Live Customer Directory & Profile edit, Family Inquiry submission -> `ACT-02` Inbox -> Inquiry-to-Case conversion, 4-Chapel & Crew conflict-checked scheduler, P.D. 856 verification gate, 5-stage milestone stepper synchronized to Family Portal |
| **Phase 3** | Pre-Need & Finance (`UC-04`, `ACT-03`) | **Done** | `UC-04` Pre-Need enrollment (`IC-PN-*` unique constraint returning `ERR_DUP_CONTRACT_REF`, centavo-exact 36-month schedule, agreement PDF upload/download), dynamic `?installment=` checkout inside `<Suspense>`, walk-in POS, duplicate payment protection, `@media print` 80mm Official Receipts, simulated Xero batch sync |
| **Phase 4** | Inventory & Procurement (`ACT-04`, `TC-08`, `TC-09`, `TC-10`) | **Done** | Live Memorial Catalog synced with warehouse stock, `TC-08` `SELECT ... FOR UPDATE` last-unit conflict + alternative SKUs, `TC-09` mandatory reason-coded stock adjustments, Supplier Directory & Structured CSV PO Import, Purchase Orders & `TC-10` partial deliveries (`PARTIAL` -> `DELIVERED`) |
| **Phase 5** | Notifications & Integrations (`ACT-05`, `Module H`, `TC-07`, `TC-10`) | **Done** | Centralized Notification Center & Family Bell Drawer, T-5 reminder deduplicated batch, persistent HTTP `503` exponential backoff retry queue (`30s → 120s → 480s → 1920s`), `TC-07` PayMongo HMAC-SHA256 validator returning `401` + security audit log |
| **Phase 6** | Reporting, Brand Cleanup & Finalization | **Done** | Database-backed Sales, Receivable Aging, Chapel Utilization, Inventory, and Audit reports with RFC 4180 CSV downloads & print views; strict 6-color brand palette cleanup (0 `amber-*`/`red-*` classes); branded `app/not-found.tsx`; standardized `EC-SVC-2026-0041`, `EC-OR-2026-10482`, and 4 Mati chapels |
| **Phase 7** | Firebase Migration Prep & Verification | **Done** | `docs/DATABASE_DOCUMENTATION.md`, `docs/API_DOCUMENTATION.md`, `docs/SECURITY_DOCUMENTATION.md`, `docs/FIREBASE_MIGRATION_GUIDE.md`, `tests/run-system-tests.mjs`, and `docs/TESTING_REPORT.md` |
