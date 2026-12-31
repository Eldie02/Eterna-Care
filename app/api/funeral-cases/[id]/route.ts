import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  ValidationError,
  handleApiError,
  optionalString,
  requireEnum,
  requirePositiveInt,
  requireString,
} from "@/lib/validations/validators";
import type { CaseStage } from "@/types/domain";

const STAGES: readonly CaseStage[] = [
  "INTAKE",
  "EMBALMING",
  "CHAPEL_VIEWING",
  "INTERMENT",
  "COMPLETED",
];

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-01", "ACT-02", "ACT-03", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const caseId = requirePositiveInt(Number(id), "Case ID");
    const repos = getRepositories();
    const funeralCase = await repos.funeralCases.findCaseById(caseId);
    if (!funeralCase) {
      return NextResponse.json(
        { ok: false, code: "ERR_NOT_FOUND", error: "Funeral case not found." },
        { status: 404 }
      );
    }

    if (
      auth.session.user.actorCode === "ACT-01" &&
      funeralCase.customerId !== auth.session.customerId
    ) {
      return NextResponse.json(
        { ok: false, code: "ERR_FORBIDDEN", error: "Access denied." },
        { status: 403 }
      );
    }

    return NextResponse.json({ ok: true, funeralCase });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-02", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const caseId = requirePositiveInt(Number(id), "Case ID");
    const body = (await request.json()) as Record<string, unknown>;
    const action = requireString(body.action, "Update action", 40);

    const repos = getRepositories();
    const existing = await repos.funeralCases.findCaseById(caseId);
    if (!existing) {
      return NextResponse.json(
        { ok: false, code: "ERR_NOT_FOUND", error: "Funeral case not found." },
        { status: 404 }
      );
    }

    if (action === "VERIFY_PD856") {
      const deathCertRef = requireString(
        body.deathCertRef,
        "P.D. 856 Death Certificate Reference",
        80
      );
      const updated = await repos.funeralCases.verifyPd856Permit(
        caseId,
        deathCertRef,
        auth.session.user.userId
      );

      await repos.notifications.enqueueAndDispatchSimulated({
        customerId: existing.customerId,
        recipientAddress: existing.customerMobile,
        channel: "SMS",
        templateType: "PERMIT_CLEARED",
        subject: `P.D. 856 Permit Verified (${existing.caseNumber})`,
        messageBody: `MCC EternaCare: Sanitary permit & death certificate ${deathCertRef} for ${existing.deceasedFullName} (${existing.caseNumber}) has been verified.`,
        relatedEntityType: "FUNERAL_CASE",
        relatedEntityRef: existing.caseNumber,
      });

      await repos.auditLogs.appendAuditLog({
        userId: auth.session.user.userId,
        actorName: auth.session.user.fullName,
        actorCode: auth.session.user.actorCode,
        actionCode: "PD856_PERMIT_CLEARED",
        entityTable: "funeral_cases",
        entityRef: existing.caseNumber,
        details: { deathCertRef },
        ipAddress: extractClientIp(request),
      });

      return NextResponse.json({ ok: true, funeralCase: updated });
    }

    if (action === "ASSIGN_RESOURCES") {
      const chapelId = body.chapelId ? Number(body.chapelId) : null;
      const viewingStart =
        optionalString(body.viewingStart, 32) ||
        existing.viewingStart ||
        "2026-12-31 08:00:00";
      const viewingEnd =
        optionalString(body.viewingEnd, 32) ||
        existing.viewingEnd ||
        "2027-01-02 18:00:00";

      // P.D. 856 rule: Chapel assignment requires sanitary permit clearance
      if (chapelId && !existing.pd856Verified) {
        throw new ValidationError(
          "P.D. 856 Compliance Hold: Death certificate must be verified before assigning a viewing chapel.",
          "ERR_PD856_HOLD",
          409
        );
      }

      if (chapelId) {
        const overlap = await repos.chapels.hasOverlappingBooking({
          chapelId,
          viewingStart,
          viewingEnd,
          excludeCaseId: caseId,
        });
        if (overlap.conflict) {
          throw new ValidationError(
            `Chapel schedule conflict: Already booked by ${overlap.conflictingCaseNumber}${overlap.conflictingFamily ? ` (${overlap.conflictingFamily})` : ""}.`,
            "ERR_CHAPEL_CONFLICT",
            409
          );
        }
      }

      const updated = await repos.funeralCases.assignChapelAndCrew(caseId, {
        chapelId,
        directorStaffId: body.directorStaffId
          ? Number(body.directorStaffId)
          : undefined,
        embalmerStaffId: body.embalmerStaffId
          ? Number(body.embalmerStaffId)
          : undefined,
        driverStaffId: body.driverStaffId
          ? Number(body.driverStaffId)
          : undefined,
        viewingStart,
        viewingEnd,
        intermentDatetime: optionalString(body.intermentDatetime, 32),
        updatedBy: auth.session.user.userId,
      });

      if (updated?.chapelName) {
        await repos.notifications.enqueueAndDispatchSimulated({
          customerId: updated.customerId,
          recipientAddress: updated.customerMobile,
          channel: "SMS",
          templateType: "BOOKING_CONFIRMATION",
          subject: `Chapel & Crew Assigned (${updated.caseNumber})`,
          messageBody: `MCC EternaCare: ${updated.chapelName} and service crew have been assigned for ${updated.deceasedFullName} (${updated.caseNumber}).`,
          relatedEntityType: "FUNERAL_CASE",
          relatedEntityRef: updated.caseNumber,
        });
      }

      await repos.auditLogs.appendAuditLog({
        userId: auth.session.user.userId,
        actorName: auth.session.user.fullName,
        actorCode: auth.session.user.actorCode,
        actionCode: "CASE_RESOURCES_ASSIGNED",
        entityTable: "funeral_cases",
        entityRef: existing.caseNumber,
        details: {
          chapelId,
          directorStaffId: body.directorStaffId ?? null,
          embalmerStaffId: body.embalmerStaffId ?? null,
          driverStaffId: body.driverStaffId ?? null,
        },
        ipAddress: extractClientIp(request),
      });

      return NextResponse.json({ ok: true, funeralCase: updated });
    }

    if (action === "ADVANCE_STAGE") {
      const nextStage = requireEnum(body.nextStage, STAGES, "Case stage");
      if (nextStage !== "INTAKE" && !existing.pd856Verified) {
        throw new ValidationError(
          "P.D. 856 Compliance Hold: Verify death certificate before advancing beyond INTAKE.",
          "ERR_PD856_HOLD",
          409
        );
      }

      const updated = await repos.funeralCases.updateCaseStage(
        caseId,
        nextStage,
        auth.session.user.userId
      );

      await repos.notifications.enqueueAndDispatchSimulated({
        customerId: existing.customerId,
        recipientAddress: existing.customerMobile,
        channel: "IN_APP",
        templateType: "BOOKING_CONFIRMATION",
        subject: `Case ${existing.caseNumber} Stage: ${nextStage.replace(/_/g, " ")}`,
        messageBody: `Arrangement milestone for ${existing.deceasedFullName} updated to ${nextStage.replace(/_/g, " ")}.`,
        relatedEntityType: "FUNERAL_CASE",
        relatedEntityRef: existing.caseNumber,
      });

      await repos.auditLogs.appendAuditLog({
        userId: auth.session.user.userId,
        actorName: auth.session.user.fullName,
        actorCode: auth.session.user.actorCode,
        actionCode: "CASE_STAGE_UPDATED",
        entityTable: "funeral_cases",
        entityRef: existing.caseNumber,
        details: { fromStage: existing.currentStage, toStage: nextStage },
        ipAddress: extractClientIp(request),
      });

      return NextResponse.json({ ok: true, funeralCase: updated });
    }

    throw new ValidationError(`Unsupported action: ${action}`);
  } catch (err) {
    return handleApiError(err);
  }
}
