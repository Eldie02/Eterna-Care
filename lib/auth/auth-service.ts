import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import {
  getAuthCookieName,
  signSessionToken,
  verifySessionToken,
} from "./session-token";
import type { ActorCode, AuthenticatedSession, UserRecord } from "@/types/domain";

const DEFAULT_RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const DEFAULT_MAX_ATTEMPTS = 12;
// shortcut: in-memory IP rate bucket is per Node process, upgrade to Redis or a MySQL rate_limits table when scaling horizontally.
const ipRateBuckets = new Map<string, number[]>();

export function extractClientIp(request?: Request | NextRequest): string {
  if (!request) return "127.0.0.1";
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) {
    return fwd.split(",")[0].trim() || "127.0.0.1";
  }
  return request.headers.get("x-real-ip")?.trim() || "127.0.0.1";
}

export function checkRateLimit(
  bucketKey: string,
  maxAttempts = DEFAULT_MAX_ATTEMPTS,
  windowMs = DEFAULT_RATE_WINDOW_MS
): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const existing = (ipRateBuckets.get(bucketKey) ?? []).filter(
    (ts) => now - ts < windowMs
  );
  ipRateBuckets.set(bucketKey, existing);

  if (existing.length >= maxAttempts) {
    const oldest = existing[0];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((windowMs - (now - oldest)) / 1000)
    );
    return { allowed: false, retryAfterSeconds };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordRateLimitHit(
  bucketKey: string,
  windowMs = DEFAULT_RATE_WINDOW_MS
): void {
  const now = Date.now();
  const existing = (ipRateBuckets.get(bucketKey) ?? []).filter(
    (ts) => now - ts < windowMs
  );
  existing.push(now);
  ipRateBuckets.set(bucketKey, existing);
}

export function clearRateLimitBucket(bucketKey: string): void {
  ipRateBuckets.delete(bucketKey);
}

export function rateLimitedResponse(
  actionLabel: string,
  retryAfterSeconds: number
): NextResponse {
  return NextResponse.json(
    {
      ok: false,
      code: "ERR_RATE_LIMITED",
      error: `Too many ${actionLabel} attempts. Please wait ${retryAfterSeconds} seconds before trying again.`,
      retryAfterSeconds,
    },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSeconds) },
    }
  );
}

export async function issueDatabaseSession(input: {
  user: UserRecord;
  ipAddress: string;
  userAgent: string;
}): Promise<{ token: string; maxAgeSeconds: number; sessionId: string }> {
  const repos = getRepositories();
  const ttlHours =
    input.user.actorCode === "ACT-01"
      ? Number(process.env.AUTH_FAMILY_TTL_HOURS || 24)
      : Number(process.env.AUTH_STAFF_TTL_HOURS || 12);
  const maxAgeSeconds = Math.max(3600, Math.floor(ttlHours * 3600));
  const sessionId = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + maxAgeSeconds * 1000);

  await repos.users.createSession({
    sessionId,
    userId: input.user.userId,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent || "EternaCare Browser Client",
    expiresAt,
  });

  const token = await signSessionToken({
    sid: sessionId,
    uid: input.user.userId,
    act: input.user.actorCode,
    exp: Math.floor(expiresAt.getTime() / 1000),
  });

  return { token, maxAgeSeconds, sessionId };
}

export function setAuthSessionCookie(
  response: NextResponse,
  token: string,
  maxAgeSeconds: number
): void {
  response.cookies.set({
    name: getAuthCookieName(),
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  });
}

export function clearAuthSessionCookie(response: NextResponse): void {
  response.cookies.set({
    name: getAuthCookieName(),
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentSession(): Promise<AuthenticatedSession | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(getAuthCookieName())?.value;
  const verified = await verifySessionToken(rawToken);
  if (!verified) return null;

  const repos = getRepositories();
  return repos.users.findActiveSession(verified.sid);
}

export async function getSessionFromRequest(
  request: NextRequest
): Promise<AuthenticatedSession | null> {
  const rawToken = request.cookies.get(getAuthCookieName())?.value;
  const verified = await verifySessionToken(rawToken);
  if (!verified) return null;

  const repos = getRepositories();
  return repos.users.findActiveSession(verified.sid);
}

export function userHasPermission(
  user: UserRecord,
  permission: string
): boolean {
  if (user.actorCode === "ACT-05") return true;
  if (user.permissions.includes("admin:all")) return true;
  return user.permissions.includes(permission);
}

export async function requireApiAuth(
  request: NextRequest,
  options?: {
    allowedActors?: ActorCode[];
    requiredPermission?: string;
  }
): Promise<
  | { ok: true; session: AuthenticatedSession }
  | { ok: false; response: NextResponse }
> {
  const session = await getSessionFromRequest(request);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          code: "ERR_UNAUTHENTICATED",
          error: "Authentication required. Please sign in to EternaCare.",
        },
        { status: 401 }
      ),
    };
  }

  if (options?.allowedActors && options.allowedActors.length > 0) {
    const actorAllowed =
      options.allowedActors.includes(session.user.actorCode) ||
      session.user.actorCode === "ACT-05";
    if (!actorAllowed) {
      return {
        ok: false,
        response: NextResponse.json(
          {
            ok: false,
            code: "ERR_FORBIDDEN_ACTOR",
            error: `Role ${session.user.actorCode} (${session.user.roleName}) is not authorized for this resource.`,
          },
          { status: 403 }
        ),
      };
    }
  }

  if (
    options?.requiredPermission &&
    !userHasPermission(session.user, options.requiredPermission)
  ) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          code: "ERR_FORBIDDEN_PERMISSION",
          error: `Missing required permission: ${options.requiredPermission}`,
        },
        { status: 403 }
      ),
    };
  }

  return { ok: true, session };
}
