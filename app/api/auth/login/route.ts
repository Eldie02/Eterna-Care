import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import {
  FirebaseAdminNotConfiguredError,
  getAdminAuth,
} from "@/lib/firebase/admin";
import { getDefaultHomeForActor } from "@/lib/auth/session-token";
import {
  checkRateLimit,
  clearRateLimitBucket,
  extractClientIp,
  issueDatabaseSession,
  rateLimitedResponse,
  recordRateLimitHit,
  setAuthSessionCookie,
} from "@/lib/auth/auth-service";
import { handleApiError, optionalString } from "@/lib/validations/validators";

export async function POST(request: NextRequest) {
  try {
    const ip = extractClientIp(request);
    const body = (await request.json()) as Record<string, unknown>;
    const rawEmail = optionalString(body.email, 160)?.toLowerCase() ?? null;
    const idToken = optionalString(body.idToken, 4096);
    const clientAuthFailed = body.clientAuthFailed === true;

    const ipKey = `login:ip:${ip}`;
    const initialRateKey = rawEmail ? `login:${ip}:${rawEmail}` : null;

    const ipCheck = checkRateLimit(ipKey, 25);
    if (!ipCheck.allowed) {
      return rateLimitedResponse("sign-in", ipCheck.retryAfterSeconds);
    }
    if (initialRateKey) {
      const rateCheck = checkRateLimit(initialRateKey, 12);
      if (!rateCheck.allowed) {
        return rateLimitedResponse("sign-in", rateCheck.retryAfterSeconds);
      }
    }

    const repos = getRepositories();

    // Missing ID token or client-side Firebase signInWithEmailAndPassword failure
    if (clientAuthFailed || !idToken) {
      recordRateLimitHit(ipKey);
      if (initialRateKey) recordRateLimitHit(initialRateKey);

      if (rawEmail) {
        const existingUser = await repos.users.findByEmailWithCredentials(rawEmail);
        if (existingUser) {
          if (!existingUser.isActive) {
            return NextResponse.json(
              {
                ok: false,
                code: "ERR_ACCOUNT_DISABLED",
                error:
                  "This EternaCare account has been deactivated by an administrator.",
              },
              { status: 403 }
            );
          }
          await repos.users.recordLoginFailure(existingUser.userId, 15);
          await repos.auditLogs.appendAuditLog({
            userId: existingUser.userId,
            actorName: existingUser.fullName,
            actorCode: existingUser.actorCode,
            actionCode: "AUTH_LOGIN_FAILED",
            entityTable: "users",
            entityRef: existingUser.email,
            details: {
              reason: clientAuthFailed
                ? "Firebase invalid credentials"
                : "Missing Firebase ID token",
            },
            ipAddress: ip,
          });
        }
      }

      return NextResponse.json(
        {
          ok: false,
          code: "ERR_INVALID_CREDENTIALS",
          error: "Invalid email address or password.",
        },
        { status: 401 }
      );
    }

    const adminAuth = getAdminAuth();
    let decoded: Awaited<ReturnType<typeof adminAuth.verifyIdToken>>;
    try {
      decoded = await adminAuth.verifyIdToken(idToken, true);
    } catch (err) {
      if (err instanceof FirebaseAdminNotConfiguredError) {
        throw err;
      }
      recordRateLimitHit(ipKey);
      if (initialRateKey) recordRateLimitHit(initialRateKey);
      return NextResponse.json(
        {
          ok: false,
          code: "ERR_INVALID_CREDENTIALS",
          error: "Invalid or expired Firebase authentication token. Please sign in again.",
        },
        { status: 401 }
      );
    }

    const tokenEmail = (decoded.email || rawEmail || "").trim().toLowerCase();
    const effectiveRateKey = tokenEmail
      ? `login:${ip}:${tokenEmail}`
      : initialRateKey;

    if (effectiveRateKey && effectiveRateKey !== initialRateKey) {
      const tokenRateCheck = checkRateLimit(effectiveRateKey, 12);
      if (!tokenRateCheck.allowed) {
        return rateLimitedResponse("sign-in", tokenRateCheck.retryAfterSeconds);
      }
    }

    let userWithCreds = await repos.users.findByFirebaseUid(decoded.uid);
    if (!userWithCreds && tokenEmail) {
      const byEmail = await repos.users.findByEmailWithCredentials(tokenEmail);
      if (byEmail) {
        if (byEmail.firebaseUid && byEmail.firebaseUid !== decoded.uid) {
          return NextResponse.json(
            {
              ok: false,
              code: "ERR_UID_MISMATCH",
              error:
                "This email is already linked to a different Firebase identity. Contact System Administration.",
            },
            { status: 403 }
          );
        }
        if (!byEmail.firebaseUid) {
          await repos.users.linkFirebaseUid(byEmail.userId, decoded.uid);
        }
        userWithCreds = { ...byEmail, firebaseUid: decoded.uid };
      }
    }

    if (!userWithCreds) {
      recordRateLimitHit(ipKey);
      if (effectiveRateKey) recordRateLimitHit(effectiveRateKey);
      return NextResponse.json(
        {
          ok: false,
          code: "ERR_INVALID_CREDENTIALS",
          error: "No EternaCare profile is linked to this account.",
        },
        { status: 401 }
      );
    }

    if (!userWithCreds.isActive) {
      return NextResponse.json(
        {
          ok: false,
          code: "ERR_ACCOUNT_DISABLED",
          error:
            "This EternaCare account has been deactivated by an administrator.",
        },
        { status: 403 }
      );
    }

    if (userWithCreds.lockedUntil) {
      const lockTime = new Date(
        userWithCreds.lockedUntil.replace(" ", "T")
      ).getTime();
      if (Number.isFinite(lockTime) && lockTime > Date.now()) {
        return NextResponse.json(
          {
            ok: false,
            code: "ERR_ACCOUNT_LOCKED",
            error: `Account temporarily locked due to repeated failed attempts until ${userWithCreds.lockedUntil}.`,
          },
          { status: 423 }
        );
      }
    }

    // Best-effort sync of custom claim actorCode on first link or drift
    if (decoded.actorCode !== userWithCreds.actorCode) {
      await adminAuth
        .setCustomUserClaims(decoded.uid, { actorCode: userWithCreds.actorCode })
        .catch(() => undefined);
    }

    if (effectiveRateKey) clearRateLimitBucket(effectiveRateKey);
    await repos.users.recordLoginSuccess(userWithCreds.userId);

    const { token, maxAgeSeconds } = await issueDatabaseSession({
      user: userWithCreds,
      ipAddress: ip,
      userAgent: request.headers.get("user-agent") || "Browser",
    });

    await repos.auditLogs.appendAuditLog({
      userId: userWithCreds.userId,
      actorName: userWithCreds.fullName,
      actorCode: userWithCreds.actorCode,
      actionCode: "AUTH_LOGIN_SUCCESS",
      entityTable: "user_sessions",
      entityRef: userWithCreds.email,
      details: {
        roleName: userWithCreds.roleName,
        authProvider: "firebase",
        firebaseUid: decoded.uid,
      },
      ipAddress: ip,
    });

    const customer = await repos.customers.findByUserId(userWithCreds.userId);
    const redirectTo = getDefaultHomeForActor(userWithCreds.actorCode);

    const response = NextResponse.json({
      ok: true,
      user: {
        userId: userWithCreds.userId,
        roleId: userWithCreds.roleId,
        actorCode: userWithCreds.actorCode,
        roleName: userWithCreds.roleName,
        permissions: userWithCreds.permissions,
        fullName: userWithCreds.fullName,
        email: userWithCreds.email,
        firebaseUid: decoded.uid,
        mobileNo: userWithCreds.mobileNo,
        isActive: userWithCreds.isActive,
        lastLoginAt: userWithCreds.lastLoginAt,
        createdAt: userWithCreds.createdAt,
      },
      customerId: customer?.customerId ?? null,
      redirectTo,
    });

    setAuthSessionCookie(response, token, maxAgeSeconds);
    return response;
  } catch (err) {
    return handleApiError(err);
  }
}
