# Stage 2 Firebase Provider Slot (Intentionally Unimplemented in Stage 1)

Per the EternaCare dual-database architecture specification:

- **Stage 1 (Active):** `DATABASE_PROVIDER=mysql` resolves all 13 repositories from `lib/db/providers/mysql/`.
- **Stage 2 (Planned Production):** `DATABASE_PROVIDER=firebase` will implement the exact repository interfaces in `lib/db/interfaces/repositories.ts` backed by Firebase Firestore, Firebase Authentication, and Firebase Storage.

No Firebase SDK packages (`firebase` / `firebase-admin`) or placeholder mock classes are installed in Stage 1. Selecting `DATABASE_PROVIDER=firebase` in Stage 1 throws an explicit `UnimplementedDatabaseProviderError` from `lib/db/database-provider.ts`. See `docs/FIREBASE_MIGRATION_GUIDE.md` for full collection schemas, security rules, and migration steps.
