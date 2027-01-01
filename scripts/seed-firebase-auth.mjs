import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { Client } from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");

const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD || "EternaCare@2026";
const DEMO_EMAILS = [
  "maria.santos@example.com",
  "director@mccfuneral.ph",
  "intake@mccfuneral.ph",
  "cashier@mccfuneral.ph",
  "inventory@mccfuneral.ph",
  "gm@mccfuneral.ph",
];

function loadEnvLocal() {
  const envPath = path.join(projectRoot, ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

function normalizePrivateKey(raw) {
  if (!raw) return "";
  return raw.replace(/\\n/g, "\n").trim();
}

function buildPgClientConfig(databaseUrl) {
  const parsed = new URL(databaseUrl);
  const isLocal =
    parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  if (!isLocal) {
    parsed.searchParams.delete("sslmode");
  }
  return {
    connectionString: parsed.toString(),
    ssl: isLocal ? false : { rejectUnauthorized: false },
  };
}

loadEnvLocal();

const databaseUrl = process.env.DATABASE_URL?.trim();
const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY);

if (!databaseUrl) {
  console.error("[ERROR] DATABASE_URL is missing in .env.local.");
  process.exit(1);
}

if (!projectId || !clientEmail || !privateKey) {
  console.error(
    "[ERROR] Firebase Admin credentials are incomplete.\n" +
      "Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in .env.local\n" +
      "(from Firebase Console -> Project settings -> Service accounts -> Generate new private key),\n" +
      "then re-run: npm run auth:seed:firebase"
  );
  process.exit(1);
}

const adminApp =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp({
        credential: cert({ projectId, clientEmail, privateKey }),
        projectId,
      });
const adminAuth = getAuth(adminApp);

const pgClient = new Client(buildPgClientConfig(databaseUrl));
await pgClient.connect();

try {
  // Ensure firebase_uid column & unique constraint exist (idempotent, non-destructive)
  await pgClient.query(`
    ALTER TABLE public.users
      ADD COLUMN IF NOT EXISTS firebase_uid TEXT;
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'uk_users_firebase_uid'
      ) THEN
        ALTER TABLE public.users
          ADD CONSTRAINT uk_users_firebase_uid UNIQUE (firebase_uid);
      END IF;
    END $$;
  `);

  const { rows } = await pgClient.query(
    `SELECT u.user_id, u.full_name, u.email, u.is_active, u.firebase_uid, r.actor_code
     FROM public.users u
     INNER JOIN public.roles r ON r.role_id = u.role_id
     WHERE LOWER(u.email) = ANY($1::text[])
     ORDER BY u.user_id ASC`,
    [DEMO_EMAILS]
  );

  if (rows.length === 0) {
    console.error(
      "[ERROR] No seeded demo users found in Supabase public.users. Run `npm run db:reset:supabase` first if the DB is empty."
    );
    process.exit(1);
  }

  const summary = [];

  for (const row of rows) {
    const email = String(row.email).trim().toLowerCase();
    const displayName = String(row.full_name).trim();
    const actorCode = String(row.actor_code);
    const disabled = !Boolean(row.is_active);

    let fbUser;
    let action;
    try {
      fbUser = await adminAuth.getUserByEmail(email);
      await adminAuth.updateUser(fbUser.uid, {
        password: DEMO_PASSWORD,
        displayName,
        emailVerified: true,
        disabled,
      });
      action = "updated";
    } catch (err) {
      if (err?.code === "auth/user-not-found") {
        fbUser = await adminAuth.createUser({
          email,
          password: DEMO_PASSWORD,
          displayName,
          emailVerified: true,
          disabled,
        });
        action = "created";
      } else {
        throw err;
      }
    }

    await adminAuth.setCustomUserClaims(fbUser.uid, { actorCode });

    await pgClient.query(
      `UPDATE public.users SET firebase_uid = $1 WHERE user_id = $2`,
      [fbUser.uid, row.user_id]
    );

    summary.push({
      email,
      actorCode,
      action,
      firebaseUid: fbUser.uid,
    });
  }

  console.log(
    `[OK] Synced ${summary.length} EternaCare demo accounts to Firebase Auth (${projectId}) and linked firebase_uid in Supabase:\n`
  );
  console.table(summary);
} finally {
  await pgClient.end();
}
