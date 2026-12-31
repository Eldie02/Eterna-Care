import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  ValidationError,
  handleApiError,
  requirePositiveInt,
} from "@/lib/validations/validators";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, { allowedActors: ["ACT-05"] });
    if (!auth.ok) return auth.response;

    const roles = await getRepositories().users.listRoles();
    return NextResponse.json({ ok: true, roles });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, { allowedActors: ["ACT-05"] });
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as Record<string, unknown>;
    const roleId = requirePositiveInt(body.roleId, "Role ID");
    if (!Array.isArray(body.permissions)) {
      throw new ValidationError("permissions must be an array of strings.");
    }
    const permissions = body.permissions
      .map((p) => String(p).trim())
      .filter(Boolean);

    const repos = getRepositories();
    const updated = await repos.users.updateRolePermissions(roleId, permissions);

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: "ROLE_PERMISSIONS_UPDATED",
      entityTable: "roles",
      entityRef: updated?.actorCode || `ROLE-${roleId}`,
      details: { permissions },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ ok: true, role: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
