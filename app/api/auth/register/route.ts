import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { hashPassword } from "@/lib/auth/password";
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
    const email = requireEmail(body.email);
    const mobileNo = requirePhone(body.mobileNo);
    const addressBarangay =
      optionalString(body.addressBarangay, 150) || "Brgy. Menzi";
    const cityMunicipality =
      optionalString(body.cityMunicipality, 120) || "Mati City, Davao Oriental";
    const password = requireString(body.password, "Password", 128);

    if (password.length < 8) {
      throw new ValidationError(
        "Password must contain at least 8 characters."
      );
    }
    if (body.dpaConsent !== true) {
      throw new ValidationError(
        "You must accept the R.A. 10173 Data Privacy consent notice to register."
      );
    }

    const repos = getRepositories();
    const existing = await repos.users.findByEmailWithCredentials(email);
    if (existing) {
      return NextResponse.json(
        {
          ok: false,
          code: "ERR_EMAIL_EXISTS",
          error: "An account with this email address is already registered.",
        },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await repos.users.createUser({
      actorCode: "ACT-01",
      fullName,
      email,
      mobileNo,
      passwordHash,
    });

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
      details: { email, addressBarangay, dpaConsent: true },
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
