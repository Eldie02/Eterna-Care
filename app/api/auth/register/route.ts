import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { hashPassword } from "@/lib/auth/password";
import {
  FirebaseAdminNotConfiguredError,
  getAdminAuth,
} from "@/lib/firebase/admin";
import {
  checkRateLimit,
  extractClientIp,
  issueDatabaseSession,
  rateLimitedResponse,
  recordRateLimitHit,
  setAuthSessionCookie,
} from "@/lib/auth/auth-service";
import {
  ValidationError,
  handleApiError,
  optionalString,
  requireEmail,
  requirePhone,
  requireString,
} from "@/lib/validations/validators";

const REGISTER_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const REGISTER_MAX_ATTEMPTS = 5;

export async function POST(request: NextRequest) {
  try {
    const ip = extractClientIp(request);
    const rateKey = `register:ip:${ip}`;
    const rateCheck = checkRateLimit(
      rateKey,
      REGISTER_MAX_ATTEMPTS,
      REGISTER_WINDOW_MS
    );
    if (!rateCheck.allowed) {
      return rateLimitedResponse("registration", rateCheck.retryAfterSeconds);
    }
    recordRateLimitHit(rateKey, REGISTER_WINDOW_MS);

    const body = (await request.json()) as Record<string, unknown>;

    const fullName = requireString(body.fullName, "Full name", 140);
    const mobileNo = requirePhone(body.mobileNo);
    const addressBarangay =
      optionalString(body.addressBarangay, 150) || "Brgy. Menzi";
    const cityMunicipality =
      optionalString(body.cityMunicipality, 120) || "Mati City, Davao Oriental";

    if (body.dpaConsent !== true) {
      throw new ValidationError(
        "You must accept the R.A. 10173 Data Privacy consent notice to register."
      );
    }

    const idToken = requireString(body.idToken, "Firebase ID token", 4096);

    const adminAuth = getAdminAuth();
    let decoded: Awaited<ReturnType<typeof adminAuth.verifyIdToken>>;
    try {
      decoded = await adminAuth.verifyIdToken(idToken, true);
    } catch (err) {
      if (err instanceof FirebaseAdminNotConfiguredError) {
        throw err;
      }
      return NextResponse.json(
        {
          ok: false,
          code: "ERR_INVALID_ID_TOKEN",
          error: "Invalid or expired Firebase authentication token.",
        },
        { status: 401 }
      );
    }

    const email = requireEmail(decoded.email || body.email);
    const repos = getRepositories();

    const [existingByUid, existingByEmail] = await Promise.all([
      repos.users.findByFirebaseUid(decoded.uid),
      repos.users.findByEmailWithCredentials(email),
    ]);
    if (existingByUid || existingByEmail) {
      return NextResponse.json(
        {
          ok: false,
          code: "ERR_EMAIL_EXISTS",
          error: "An account with this email address is already registered.",
        },
        { status: 409 }
      );
    }

    // Store a non-usable random hash so NOT NULL password_hash remains satisfied; Firebase owns password verification.
    const passwordHash = await hashPassword(crypto.randomUUID());

    // Security invariant: public registration ALWAYS assigns ACT-01 (ignore any client-supplied role).
    const user = await repos.users.createUser({
      actorCode: "ACT-01",
      fullName,
      email,
      mobileNo,
      passwordHash,
      firebaseUid: decoded.uid,
    });

    await adminAuth
      .setCustomUserClaims(decoded.uid, { actorCode: "ACT-01" })
      .catch(() => undefined);

    const existingCustomer = await repos.customers.findByEmail(email);
    const customer = existingCustomer
      ? (await repos.customers.updateCustomer(existingCustomer.customerId, {
          fullName,
          email,
          mobileNo,
          addressBarangay,
          cityMunicipality,
        })) ?? existingCustomer
      : await repos.customers.createCustomer({
          userId: user.userId,
          fullName,
          email,
          mobileNo,
          addressBarangay,
          cityMunicipality,
          createdBy: user.userId,
        });

    const { token, maxAgeSeconds } = await issueDatabaseSession({
      user,
      ipAddress: ip,
      userAgent: request.headers.get("user-agent") || "Browser",
    });

    await repos.auditLogs.appendAuditLog({
      userId: user.userId,
      actorName: user.fullName,
      actorCode: "ACT-01",
      actionCode: "FAMILY_ACCOUNT_REGISTERED",
      entityTable: "customers",
      entityRef: `CUST-${customer.customerId}`,
      details: {
        email,
        addressBarangay,
        dpaConsent: true,
        authProvider: "firebase",
        firebaseUid: decoded.uid,
      },
      ipAddress: ip,
    });

    const response = NextResponse.json(
      {
        ok: true,
        user,
        customer,
        redirectTo: "/portal",
      },
      { status: 201 }
    );
    setAuthSessionCookie(response, token, maxAgeSeconds);
    return response;
  } catch (err) {
    return handleApiError(err);
  }
}
