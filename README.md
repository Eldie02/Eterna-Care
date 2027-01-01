# EternaCare — Funeral Service and Memorial Management System

> **"Care Beyond a Lifetime."**  
> **Organization:** MCC Funeral Corporation — Brgy. Menzi, Mati City, Davao Oriental, Philippines  
> **Course:** ITP-133 – System Integration and Architecture  
> **Group:** Coach Mavs (Peejay Perucho, Janne Denzelle P. Tagupa, Leopoldo Dumadangon III, Christian Ace Acpac, Khen Lesther Bedia)

EternaCare is a database-driven web application for managing funeral arrangements, bereaved family inquiries, R.A. 9829 Pre-Need service agreements and 36-month installment schedules, memorial product reservations, inventory & supplier purchase orders, official 80mm receipts, and customer notifications.

---

## Technology Stack

- **Frontend & Server:** Next.js 16 (`cacheComponents: true`, `proxy.ts`), React 19, TypeScript, Tailwind CSS v4
- **Database:** Supabase PostgreSQL (27-table 3NF schema with RLS enabled; local XAMPP MySQL fallback preserved via repository abstraction)
- **Authentication:** Firebase Authentication (Email/Password + ID token verification via `firebase-admin`) paired with server-backed `HttpOnly` `ec_session` HMAC cookies and 5-actor RBAC
- **Document Storage:** Supabase Storage private bucket (`eternacare-documents`) for Pre-Need agreements & attachments
- **Hosting:** Vercel (Next.js 16 SSR, Route Handlers, and `proxy.ts`)

---

## Five Application Actors & Demo Accounts

All seeded demo accounts share the password **`EternaCare@2026`**:

| Actor | Role | Demo Email | Default Workspace |
| --- | --- | --- | --- |
| `ACT-01` | Bereaved Family / Pre-Need Planholder | `maria.santos@example.com` | `/portal` |
| `ACT-02` | Funeral Operations (Director & Intake) | `director@mccfuneral.ph` / `intake@mccfuneral.ph` | `/workspace/operations` |
| `ACT-03` | Finance & Cashier | `cashier@mccfuneral.ph` | `/workspace/finance` |
| `ACT-04` | Inventory & Procurement | `inventory@mccfuneral.ph` | `/workspace/inventory` |
| `ACT-05` | General Manager / System Admin | `gm@mccfuneral.ph` | `/workspace/admin` |

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` (gitignored) and fill in your Supabase Pooler `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, Firebase Web SDK (`NEXT_PUBLIC_FIREBASE_*`), and Firebase Admin (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`).

3. **Initialize Supabase schema & seeds** *(skip if your shared Supabase database is already seeded)*:
   ```bash
   npm run db:reset:supabase
   ```

4. **Seed & link Firebase Auth demo accounts:**
   Ensure **Email/Password** is enabled in Firebase Console (`Authentication -> Sign-in method`), then run:
   ```bash
   npm run auth:seed:firebase
   ```

5. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Useful Scripts

- `npm run dev` — Start Next.js development server
- `npm run build` — Production build (`tsc`, Turbopack, Next.js 16)
- `npm run lint` — Run ESLint
- `npm run db:reset:supabase` — Apply Supabase PostgreSQL schema & demo seed data
- `npm run db:reset` — Apply local XAMPP MySQL schema & demo seed data
- `npm run auth:seed:firebase` — Create/sync the 6 demo accounts in Firebase Auth and link `firebase_uid` in Supabase

---

## Deployment (Vercel — Recommended Free Tier)

1. Push the repository to GitHub (`.env.local` is excluded by `.gitignore`).
2. Import the project in **Vercel** and add the variables from `.env.local` under **Project Settings -> Environment Variables** (paste `FIREBASE_PRIVATE_KEY` without outer quotes).
3. Add your deployed `*.vercel.app` domain to Firebase Console -> **Authentication -> Settings -> Authorized domains**.

---

## Project Documentation

- [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md)
- [`docs/DATABASE_DOCUMENTATION.md`](docs/DATABASE_DOCUMENTATION.md)
- [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md)
- [`docs/SECURITY_DOCUMENTATION.md`](docs/SECURITY_DOCUMENTATION.md)
- [`docs/FIREBASE_MIGRATION_GUIDE.md`](docs/FIREBASE_MIGRATION_GUIDE.md)
- [`docs/TESTING_REPORT.md`](docs/TESTING_REPORT.md)
