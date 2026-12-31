# EternaCare — Stage 2 Firebase Migration Guide

**Current Stage (Stage 1):** Local XAMPP MySQL (`DATABASE_PROVIDER=mysql`, `STORAGE_PROVIDER=local`). Firebase SDKs are intentionally **not installed or initialized**.  
**Target Production Stage (Stage 2):** Firebase Firestore, Firebase Authentication, Firebase Storage, and Firebase Security Rules — switched cleanly via `lib/db/database-provider.ts` and `lib/storage/storage-provider.ts` without rewriting frontend components or API contracts.

---

## 1. Existing MySQL Database Structure (Stage 1 Baseline)
Stage 1 runs 27 InnoDB 3NF tables grouped into 8 domains: Auth (`roles`, `users`, `user_sessions`), Customers (`customers`, `customer_inquiries`), Funeral Ops (`funeral_packages`, `chapel_facilities`, `staff_members`, `funeral_cases`, `funeral_case_milestones`), Documents (`documents`), Pre-Need (`pre_need_contracts`, `pre_need_installments`), Finance (`payments`, `official_receipts`), Inventory & Procurement (`memorial_products`, `inventory`, `product_reservations`, `stock_adjustments`, `suppliers`, `purchase_orders`, `purchase_order_items`, `supplier_deliveries`), and Notifications/Governance (`notifications`, `notification_attempts`, `webhook_events`, `audit_logs`).

## 2. Proposed Firestore Collection Structure
| Collection Path | Document ID Strategy | Embedded / Subcollection Design |
|---|---|---|
| `roles/{actorCode}` | `ACT-01`..`ACT-05` | `permissions: string[]` |
| `users/{uid}` | Firebase Auth `uid` | `actorCode`, `customerId`, `isActive`, `legacyMysqlUserId` |
| `customers/{customerId}` | Auto-ID / migrated ID | Contact info, `userId`, `dpaConsentAt` |
| `inquiries/{inquiryId}` | Auto-ID | Contact info, `preferredPackageId`, `status`, `convertedCaseId` |
| `funeralPackages/{packageCode}` | `PKG-*` | Highlights, inclusions, `basePrice` |
| `chapels/{chapelCode}` | `CHP-A`..`CHP-D` | Capacity, `dailyRate`, `status`, `activeCaseSummary` |
| `staff/{staffCode}` | `STF-*` | `specialtyRole`, `licenseNo`, `availabilityStatus` |
| `funeralCases/{caseNumber}` | `EC-SVC-YYYY-XXXX` | Denormalized customer/chapel/crew names + embedded 5-item `milestones[]` array |
| `preNeedContracts/{contractNumber}` | `IC-PN-YYYY-XXXX` | Natural unique key + subcollection `installments/{installmentNo}` |
| `contractRefs/{contractNumber}` | `IC-PN-YYYY-XXXX` | Atomic uniqueness registry document (Section 10) |
| `payments/{idempotencyKey}` | `idempotencyKey` | Atomic idempotent payment + embedded `receipt` snapshot |
| `receipts/{receiptNumber}` | `EC-OR-YYYY-XXXXX` | Printable 80mm receipt lookup doc |
| `memorialProducts/{sku}` | SKU (e.g. `CSK-NAR-03`) | Combines `memorial_products` + `inventory` (`qtyOnHand`, `qtyReserved`) in **one document** for atomic locking |
| `reservations/{reservationCode}` | `RES-YYYY-XXXX` | Customer/case refs, `sku`, `quantity`, `inscriptionNotes` |
| `stockAdjustments/{adjId}` | Auto-ID | Immutable movement audit (`reasonCode`, `previousQty`, `newQty`) |
| `suppliers/{supplierCode}` | `SUP-*` | Contact info + `integrationMode` |
| `purchaseOrders/{poNumber}` | `PO-YYYY-XXXX` | Embedded `items[]` array + subcollection `deliveries/{deliveryId}` |
| `notifications/{dedupeKeyOrAutoId}` | `dedupeKey` when present | Embedded `attempts[]` array (max 4 entries) + `nextRetryAt` |
| `webhookEvents/{webhookId}` | Auto-ID | PayMongo signature & HTTP status log |
| `documents/{docId}` | Auto-ID | `storagePath`, `ownerType`, `ownerId`, `mimeType` |
| `auditLogs/{logId}` | Auto-ID | Append-only R.A. 10173 audit trail |

## 3. MySQL-to-Firestore Field Mapping
- `DECIMAL(12,2)` → store integer **`amountCentavos`** (e.g., `350000` for `₱3,500.00`) alongside display float `amountPhp` to avoid IEEE-754 rounding drift.
- `DATETIME` / `TIMESTAMP` → Firestore `Timestamp` (`Timestamp.fromDate(...)`); ISO `DATE` strings (`YYYY-MM-DD`) remain strings for range queries (`dueDate <= '2027-01-08'`).
- `TINYINT(1)` → native `boolean`.
- `LONGTEXT` JSON columns (`permissions_json`, `highlights_json`) → native Firestore `string[]` / maps.
- `snake_case` SQL columns → `camelCase` matching `types/domain.ts` directly.

## 4. Relationship Mapping (Relational → Document)
Firestore lacks SQL `JOIN`s and enforced foreign keys:
- **1:1 tight coupling (`memorial_products` + `inventory`):** Merge into `memorialProducts/{sku}` so reservation checks and stock decrements lock a single document.
- **1:Few bounded children (`funeral_case_milestones` = 5 rows, `purchase_order_items` ≤ 20 rows, `notification_attempts` ≤ 4 rows):** Embed as arrays inside the parent document.
- **1:Many medium/unbounded (`pre_need_installments` = 36 rows, `payments`, `auditLogs`):** Use subcollections (`preNeedContracts/{id}/installments`) or top-level indexed collections with denormalized display fields (`customerName`, `contractNumber`) updated via server services.

## 5. Authentication Migration (MySQL bcrypt → Firebase Authentication)
Existing MySQL passwords use `bcryptjs` cost-12 (`$2b$12$...`), which Firebase Admin `importUsers()` supports via `hash: { algorithm: 'BCRYPT' }`:
1. **Option A — Bulk Bcrypt Import (Recommended):** Export `(email, full_name, password_hash, actor_code)` from MySQL and run `admin.auth().importUsers(records, { hash: { algorithm: 'BCRYPT' } })`, then set Custom Claims (`{ actorCode, customerId }`) via `setCustomUserClaims(uid, claims)`.
2. **Option B — Password-Reset / Lazy Cutover Fallback:** If any account cannot be imported directly, issue password-reset emails via `generatePasswordResetLink()` or perform one-time server verification against MySQL hash during a transition window and write the user into Firebase Auth.
3. **Session Cookies:** Replace MySQL `user_sessions` with `admin.auth().createSessionCookie(idToken, { expiresIn })` stored in the same `HttpOnly` `ec_session` cookie so `proxy.ts` and Route Handlers retain identical cookie semantics.

## 6. Storage Migration (`LocalDiskStorageProvider` → `FirebaseStorageProvider`)
1. Implement `FirebaseStorageProvider implements StorageProvider` (`lib/storage/storage-provider.ts`) using Firebase Admin Storage (`bucket.file(\`agreements/\${storedFilename}\`)`).
2. Copy files from `./storage/uploads/*` to `gs://<bucket>/agreements/` and update `documents.storageProvider = "firebase"`.
3. Retain server-side validation (magic bytes, `<= 5 MB`) and authenticated streaming or short-lived signed URLs (`getSignedUrl({ expires: Date.now() + 5 * 60_000 })`).

## 7. Transaction Migration (`withMysqlTransaction` → `db.runTransaction`)
- Firestore transactions automatically retry on contention and cap at **500 document writes** and **10 seconds**.
- Enrolling a 36-month Pre-Need contract writes `1` lock doc + `1` contract doc + `36` installment docs = **38 writes**, well inside the 500-write limit.
- All reads inside `db.runTransaction` MUST precede all writes.

## 8. Inventory Concurrency Strategy (`TC-08` Last-Unit Conflict)
Inside `db.runTransaction(async (tx) => ...)`:
1. Read `memorialProducts/{sku}` (contains both `qtyOnHand` and `qtyReserved`).
2. Compute `available = qtyOnHand - qtyReserved`. If `available < quantity`, abort transaction and query same-category products with `qtyAvailable >= quantity` outside the transaction to return `409 ERR_LAST_UNIT_CONFLICT` + `alternatives[]`.
3. Otherwise atomically update `qtyReserved: FieldValue.increment(quantity)`, `qtyAvailable: available - quantity`, and create `reservations/{reservationCode}` + `stockAdjustments/{id}` in the same transaction. Firestore optimistic concurrency guarantees only one concurrent buyer succeeds on the final unit.

## 9. Duplicate Payment Prevention
- Use the deterministic `idempotencyKey` (`inst-{contractId}-{installmentNo}`) as the **document ID** in `payments/{idempotencyKey}` and check `tx.get(installmentRef)` (`status === 'PAID'`) + `tx.get(paymentRef).exists` inside `db.runTransaction`.
- Because Firestore document IDs are strictly unique per collection, two concurrent checkouts on Installment #12 cannot create duplicate payment documents; the second caller receives `409 ERR_DUPLICATE_PAYMENT`.

## 10. Unique Contract Reference Strategy (`UC-04` / `ERR_DUP_CONTRACT_REF`)
Firestore has no `UNIQUE` secondary index. Enforce uniqueness using `contractNumber.toUpperCase()` as the primary document ID of **`preNeedContracts/{contractNumber}`** (and/or `contractRefs/{contractNumber}`):
```ts
const existing = await tx.get(db.collection("preNeedContracts").doc(contractNumber));
if (existing.exists) throw Object.assign(new Error("Duplicate"), { code: "ERR_DUP_CONTRACT_REF" });
tx.create(existing.ref, contractData);
```
`tx.create()` fails atomically if the document already exists, reproducing MySQL `uk_pre_need_contract_number` under concurrent load.

## 11. Data Migration Procedures
1. Freeze Stage 1 writes (maintenance window) and take a final `mysqldump` snapshot.
2. Run a Node ETL script (`scripts/migrate-mysql-to-firestore.mjs`, authored at Stage 2) reading each MySQL domain in dependency order (`roles` → `users` → `customers` → `packages/chapels/staff` → `cases` → `contracts/installments` → `payments/receipts` → `products+inventory` → `suppliers/POs` → `notifications/auditLogs`).
3. Upload `./storage/uploads/*` to Firebase Storage and update `documents` paths.
4. Deploy composite indexes (`firestore.indexes.json`) for filtered queries (`customerId + createdAt`, `deliveryStatus + nextRetryAt`, `category + qtyAvailable`).

## 12. Data Integrity Verification
Before cutover, run automated reconciliation checks comparing MySQL vs Firestore:
- Row/document counts match across all 27 source tables → target collections.
- Sum of `payments.amount` (verified) matches to the exact centavo.
- Every `preNeedContracts/{id}` has `sum(installments.amountDue) === contractPrice` and identical `remainingBalance`.
- Sum of `inventory.qty_on_hand` and `qty_reserved` matches `memorialProducts` totals.
- Spot-check 5 sample documents per actor and test `TC-07`–`TC-10` against a Firebase Emulator Suite instance before production cutover.

## 13. Firebase Security Rules Blueprint
Because all EternaCare writes go through trusted Next.js Server Route Handlers (Admin SDK), client-side Firestore/Storage rules adopt **default-deny**:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false; // Trusted server Route Handlers use Admin SDK
    }
  }
}
```
If direct client read listeners are added in Stage 2, restrict reads strictly via Custom Claims (`request.auth.token.actorCode == 'ACT-05'` or `resource.data.customerId == request.auth.token.customerId`), never permitting direct client writes to `payments`, `inventory`, `preNeedContracts`, or `auditLogs`.

## 14. Environment Configuration Changes
Implement the 13 repository classes in `lib/db/providers/firebase/*`, wire the `"firebase"` branch inside `lib/db/database-provider.ts`, add `FirebaseStorageProvider` in `lib/storage/storage-provider.ts`, install `firebase-admin` (server-only), and update `.env.local` / production secrets:
```env
DATABASE_PROVIDER=firebase
STORAGE_PROVIDER=firebase
FIREBASE_PROJECT_ID=eternacare-mcc-prod
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@...
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."
FIREBASE_STORAGE_BUCKET=eternacare-mcc-prod.appspot.com
```

## 15. Production Deployment Checklist
- [ ] All 13 `Firebase*Repository` classes pass `tests/run-system-tests.mjs` against Firebase Emulator / staging project.
- [ ] Composite Firestore indexes deployed and `READY`.
- [ ] Default-deny Firestore & Storage Security Rules published.
- [ ] Production secrets rotated (`AUTH_SESSION_SECRET`, `PAYMONGO_WEBHOOK_SECRET`, live Semaphore & SendGrid keys) and stored in secret manager (never `NEXT_PUBLIC_*`).
- [ ] MySQL → Firestore count & centavo reconciliation script passes with zero variance.
- [ ] Automated daily Firestore export scheduled to Cloud Storage bucket.
