import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  handleApiError,
  optionalString,
  requirePositiveInt,
  requireString,
} from "@/lib/validations/validators";
import type { CaseStage } from "@/types/domain";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-01", "ACT-02", "ACT-03", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const repos = getRepositories();
    if (auth.session.user.actorCode === "ACT-01") {
      if (!auth.session.customerId) {
        return NextResponse.json({ ok: true, cases: [] });
      }
      const cases = await repos.funeralCases.listCases({
        customerId: auth.session.customerId,
      });
      return NextResponse.json({ ok: true, cases });
    }

    const stage =
      (request.nextUrl.searchParams.get("stage") as CaseStage | null) ||
      undefined;
    const permitOnlyHold =
      request.nextUrl.searchParams.get("permitHold") === "true";

    const cases = await repos.funeralCases.listCases({
      stage,
      permitOnlyHold,
    });
    return NextResponse.json({ ok: true, cases });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-02", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as Record<string, unknown>;
    const customerId = requirePositiveInt(body.customerId, "Customer");
    const packageId = requirePositiveInt(body.packageId, "Funeral package");
    const deceasedFullName = requireString(
      body.deceasedFullName,
      "Deceased full name",
      150
    );
    const dateOfBirth = optionalString(body.dateOfBirth, 20);
    const dateOfDeath = optionalString(body.dateOfDeath, 20);
    const deathCertRef = optionalString(body.deathCertRef, 80);
    const notes = optionalString(body.notes, 800);

    const repos = getRepositories();
    const created = await repos.funeralCases.createCase({
      customerId,
      packageId,
      deceasedFullName,
      dateOfBirth,
      dateOfDeath,
      deathCertRef,
      pd856Verified: Boolean(deathCertRef),
      notes,
      createdBy: auth.session.user.userId,
    });

    await repos.notifications.enqueueAndDispatchSimulated({
      customerId,
      recipientAddress: created.customerMobile,
      channel: "SMS",
      templateType: "BOOKING_CONFIRMATION",
      subject: `Funeral Service Case ${created.caseNumber} Registered`,
      messageBody: `MCC EternaCare: Active funeral case ${created.caseNumber} for ${created.deceasedFullName} (${created.packageName}) is now open.`,
      relatedEntityType: "FUNERAL_CASE",
      relatedEntityRef: created.caseNumber,
    });

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: "FUNERAL_CASE_CREATED",
      entityTable: "funeral_cases",
      entityRef: created.caseNumber,
      details: {
        customerId,
        deceasedFullName,
        packageName: created.packageName,
        pd856Verified: created.pd856Verified,
      },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ ok: true, funeralCase: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
