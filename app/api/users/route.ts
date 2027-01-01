import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { hashPassword } from "@/lib/auth/password";
import { getAdminAuth } from "@/lib/firebase/admin";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  ValidationError,
  handleApiError,
  optionalString,
  requireEmail,
  requireEnum,
  requireString,
} from "@/lib/validations/validators";
import type { ActorCode } from "@/types/domain";

const ACTOR_CODES: readonly ActorCode[] = [
  "ACT-01",
  "ACT-02",
  "ACT-03",
  "ACT-04",
  "ACT-05",
];

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, { allowedActors: ["ACT-05"] });
    if (!auth.ok) return auth.response;

    const repos = getRepositories();
    const [users, roles] = await Promise.all([
      repos.users.listUsers(),
      repos.users.listRoles(),
    ]);

    return NextResponse.json({ ok: true, users, roles });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, { allowedActors: ["ACT-05"] });
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as Record<string, unknown>;
    const fullName = requireString(body.fullName, "Full name", 140);
    const email = requireEmail(body.email);
    const mobileNo = optionalString(body.mobileNo, 32);
    const actorCode = requireEnum(body.actorCode, ACTOR_CODES, "Actor role");
    const password = requireString(body.password, "Initial password", 128);
    if (password.length < 8) {
      throw new ValidationError("Initial password must be at least 8 characters.");
    }

    const repos = getRepositories();
    const existing = await repos.users.findByEmailWithCredentials(email);
    if (existing) {
      return NextResponse.json(
        { ok: false, code: "ERR_EMAIL_EXISTS", error: "Email already exists." },
        { status: 409 }
      );
    }

    const adminAuth = getAdminAuth();
    let firebaseUid: string;
    let createdInFirebase = false;

    try {
      const fbUser = await adminAuth.createUser({
        email,
        password,
        displayName: fullName,
        disabled: false,
      });
      firebaseUid = fbUser.uid;
      createdInFirebase = true;
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === "auth/email-already-exists") {
        const existingFb = await adminAuth.getUserByEmail(email);
        await adminAuth.updateUser(existingFb.uid, {
          password,
          displayName: fullName,
          disabled: false,
        });
        firebaseUid = existingFb.uid;
      } else {
        throw err;
      }
    }

    await adminAuth.setCustomUserClaims(firebaseUid, { actorCode });

    let created;
    try {
      const passwordHash = await hashPassword(crypto.randomUUID());
      created = await repos.users.createUser({
        actorCode,
        fullName,
        email,
        mobileNo,
        passwordHash,
        firebaseUid,
      });
    } catch (dbErr) {
      if (createdInFirebase) {
        await adminAuth.deleteUser(firebaseUid).catch(() => undefined);
      }
      throw dbErr;
    }

    if (actorCode === "ACT-01") {
      await repos.customers.createCustomer({
        userId: created.userId,
        fullName,
        email,
        mobileNo: mobileNo || "+63 917 000 0000",
        addressBarangay: "Brgy. Menzi",
        createdBy: auth.session.user.userId,
      });
    }

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: "USER_PROVISIONED",
      entityTable: "users",
      entityRef: created.email,
      details: { provisionedRole: actorCode, fullName, firebaseUid },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ ok: true, user: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
