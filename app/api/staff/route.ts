import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  handleApiError,
  requireEnum,
  requirePositiveInt,
} from "@/lib/validations/validators";
import type { StaffAvailability, StaffSpecialty } from "@/types/domain";

const AVAILABILITY_STATES: readonly StaffAvailability[] = [
  "AVAILABLE",
  "ON_DUTY",
  "ASSIGNED",
  "OFF_DUTY",
];

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-02", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const specialty =
      (request.nextUrl.searchParams.get("specialty") as StaffSpecialty | null) ||
      undefined;
    const staff = await getRepositories().staff.listStaff(specialty);
    return NextResponse.json({ ok: true, staff });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-02", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as Record<string, unknown>;
    const staffId = requirePositiveInt(body.staffId, "Staff ID");
    const status = requireEnum(
      body.availabilityStatus,
      AVAILABILITY_STATES,
      "Availability status"
    );

    const repos = getRepositories();
    const updated = await repos.staff.updateAvailability(staffId, status);

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: "STAFF_AVAILABILITY_UPDATED",
      entityTable: "staff_members",
      entityRef: updated?.staffCode || `STF-${staffId}`,
      details: { availabilityStatus: status },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ ok: true, staffMember: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
