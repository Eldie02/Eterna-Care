import {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
  type App,
} from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";

if (typeof window !== "undefined") {
  throw new Error("lib/firebase/admin is server-only.");
}

export class FirebaseAdminNotConfiguredError extends Error {
  public readonly code = "ERR_FIREBASE_ADMIN_NOT_CONFIGURED";
  public readonly status = 503;

  constructor(
    message = "Firebase Admin credentials are not configured. Set server-only FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in .env.local (or Cloud Secret Manager)."
  ) {
    super(message);
    this.name = "FirebaseAdminNotConfiguredError";
  }
}

function normalizePrivateKey(raw: string | undefined): string {
  if (!raw) return "";
  let key = raw.trim();
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1);
  }
  return key.replace(/\\n/g, "\n").trim();
}

function readAdminConfig() {
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim() || "";
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim() || "";
  const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY);
  return { projectId, clientEmail, privateKey };
}

function hasCloudRuntimeAdc(): boolean {
  return Boolean(
    process.env.K_SERVICE || process.env.GOOGLE_APPLICATION_CREDENTIALS
  );
}

export function isFirebaseAdminConfigured(): boolean {
  const { projectId, clientEmail, privateKey } = readAdminConfig();
  if (projectId && clientEmail && privateKey) return true;
  if (projectId && hasCloudRuntimeAdc()) return true;
  return false;
}

declare global {
  var __eternaCareFirebaseAdminApp: App | undefined;
}

function getAdminApp(): App {
  if (globalThis.__eternaCareFirebaseAdminApp) {
    return globalThis.__eternaCareFirebaseAdminApp;
  }

  const existing = getApps();
  if (existing.length > 0) {
    globalThis.__eternaCareFirebaseAdminApp = existing[0];
    return existing[0];
  }

  const { projectId, clientEmail, privateKey } = readAdminConfig();
  if (projectId && clientEmail && privateKey) {
    globalThis.__eternaCareFirebaseAdminApp = initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
      projectId,
    });
    return globalThis.__eternaCareFirebaseAdminApp;
  }

  if (projectId && hasCloudRuntimeAdc()) {
    globalThis.__eternaCareFirebaseAdminApp = initializeApp({
      credential: applicationDefault(),
      projectId,
    });
    return globalThis.__eternaCareFirebaseAdminApp;
  }

  throw new FirebaseAdminNotConfiguredError();
}

export function getAdminAuth(): Auth {
  return getAuth(getAdminApp());
}
