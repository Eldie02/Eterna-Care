import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import {
  getAdminAuth,
  isFirebaseAdminConfigured,
} from "@/lib/firebase/admin";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  ValidationError,
  handleApiError,
  requireEnum,
  requirePositiveInt,
} from "@/lib/validations/validators";
import type { ActorCode } from "@/types/domain";

const ACTOR_CODES: readonly ActorCode[] = [
  "ACT-01",
  "ACT-02",
  "ACT-03",
  "ACT-04",
  "ACT-05",
];

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(request, { allowedActors: ["ACT-05"] });
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const targetUserId = requirePositiveInt(Number(id), "User ID");
    const body = (await request.json()) as Record<string, unknown>;
    const repos = getRepositories();

    let updated = await repos.users.findById(targetUserId);
    if (!updated) {
      return NextResponse.json(
        { ok: false, code: "ERR_NOT_FOUND", error: "User not found." },
        { status: 404 }
      );
    }

    let firebaseUid = updated.firebaseUid ?? null;
    if (!firebaseUid && isFirebaseAdminConfigured()) {
      const fbUser = await getAdminAuth()
        .getUserByEmail(updated.email)
        .catch(() => null);
      if (fbUser) {
        firebaseUid = fbUser.uid;
        await repos.users.linkFirebaseUid(targetUserId, firebaseUid);
      }
    }

    if (typeof body.isActive === "boolean") {
      if (!body.isActive && targetUserId === auth.session.user.userId) {
        throw new ValidationError(
          "You cannot deactivate your own active administrator account."
        );
      }
      updated = await repos.users.setUserActiveStatus(
        targetUserId,
        body.isActive
      );
      if (firebaseUid && isFirebaseAdminConfigured()) {
        const adminAuth = getAdminAuth();
        await adminAuth.updateUser(firebaseUid, { disabled: !body.isActive });
        if (!body.isActive) {
          await adminAuth.revokeRefreshTokens(firebaseUid).catch(() => undefined);
        }
      }
    }

    if (body.actorCode !== undefined) {
      const nextActor = requireEnum(body.actorCode, ACTOR_CODES, "Actor role");
      updated = await repos.users.updateUserRole(targetUserId, nextActor);
      if (firebaseUid && isFirebaseAdminConfigured()) {
        await getAdminAuth().setCustomUserClaims(firebaseUid, {
          actorCode: nextActor,
        });
      }
    }

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: "USER_ACCOUNT_UPDATED",
      entityTable: "users",
      entityRef: `USR-${targetUserId}`,
      details: {
        isActive: updated?.isActive,
        actorCode: updated?.actorCode,
        firebaseUid,
      },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ ok: true, user: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
