import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { verifyPassword } from "@/lib/auth/password";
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
import {
  handleApiError,
  requireEmail,
  requireString,
} from "@/lib/validations/validators";

export async function POST(request: NextRequest) {
  try {
    const ip = extractClientIp(request);
    const body = (await request.json()) as Record<string, unknown>;
    const email = requireEmail(body.email);
    const password = requireString(body.password, "Password", 128);
    const ipKey = `login:ip:${ip}`;
    const rateKey = `login:${ip}:${email}`;

    const ipCheck = checkRateLimit(ipKey, 25);
    if (!ipCheck.allowed) {
      return rateLimitedResponse("sign-in", ipCheck.retryAfterSeconds);
    }
    const rateCheck = checkRateLimit(rateKey, 12);
    if (!rateCheck.allowed) {
      return rateLimitedResponse("sign-in", rateCheck.retryAfterSeconds);
    }

    const repos = getRepositories();
    const userWithCreds = await repos.users.findByEmailWithCredentials(email);

    if (!userWithCreds) {
      recordRateLimitHit(ipKey);
      recordRateLimitHit(rateKey);
      return NextResponse.json(
        {
          ok: false,
          code: "ERR_INVALID_CREDENTIALS",
          error: "Invalid email address or password.",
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

    const validPassword = await verifyPassword(
      password,
      userWithCreds.passwordHash
    );
    if (!validPassword) {
      recordRateLimitHit(ipKey);
      recordRateLimitHit(rateKey);
      await repos.users.recordLoginFailure(userWithCreds.userId, 15);
      await repos.auditLogs.appendAuditLog({
        userId: userWithCreds.userId,
        actorName: userWithCreds.fullName,
        actorCode: userWithCreds.actorCode,
        actionCode: "AUTH_LOGIN_FAILED",
        entityTable: "users",
        entityRef: userWithCreds.email,
        details: { reason: "Invalid password" },
        ipAddress: ip,
      });

      return NextResponse.json(
        {
          ok: false,
          code: "ERR_INVALID_CREDENTIALS",
          error: "Invalid email address or password.",
        },
        { status: 401 }
      );
    }

    clearRateLimitBucket(rateKey);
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
      details: { roleName: userWithCreds.roleName },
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
