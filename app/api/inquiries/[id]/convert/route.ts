import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  ValidationError,
  handleApiError,
  optionalString,
  requirePositiveInt,
  requireString,
} from "@/lib/validations/validators";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-02", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const inquiryId = requirePositiveInt(Number(id), "Inquiry ID");
    const body = (await request.json()) as Record<string, unknown>;

    const repos = getRepositories();
    const inquiry = await repos.customers.findInquiryById(inquiryId);
    if (!inquiry) {
      return NextResponse.json(
        { ok: false, code: "ERR_NOT_FOUND", error: "Inquiry not found." },
        { status: 404 }
      );
    }
    if (inquiry.status === "CONVERTED" && inquiry.convertedCaseId) {
      throw new ValidationError(
        `Inquiry #${inquiryId} was already converted into case ${inquiry.convertedCaseNumber}.`,
        "ERR_ALREADY_CONVERTED",
        409
      );
    }

    const deceasedFullName = requireString(
      body.deceasedFullName,
      "Deceased full name",
      150
    );
    const packageId = body.packageId
      ? requirePositiveInt(body.packageId, "Package ID")
      : inquiry.preferredPackageId || 2;
    const deathCertRef = optionalString(body.deathCertRef, 80);

    let customerId = inquiry.customerId;
    if (!customerId) {
      const existingByEmail = inquiry.contactEmail
        ? await repos.customers.findByEmail(inquiry.contactEmail)
        : null;
      if (existingByEmail) {
        customerId = existingByEmail.customerId;
      } else {
        const createdCustomer = await repos.customers.createCustomer({
          fullName: inquiry.contactName,
          email:
            inquiry.contactEmail ||
            `family.inq${inquiry.inquiryId}@mccfuneral.ph`,
          mobileNo: inquiry.contactPhone,
          addressBarangay: "Brgy. Menzi",
          createdBy: auth.session.user.userId,
        });
        customerId = createdCustomer.customerId;
      }
    }

    const funeralCase = await repos.funeralCases.createCase({
      customerId,
      packageId,
      deceasedFullName,
      dateOfDeath: optionalString(body.dateOfDeath, 20),
      deathCertRef,
      pd856Verified: Boolean(deathCertRef),
      notes: inquiry.notes,
      createdBy: auth.session.user.userId,
    });

    const updatedInquiry = await repos.customers.updateInquiryStatus(
      inquiryId,
      "CONVERTED",
      funeralCase.caseId
    );

    await repos.notifications.enqueueAndDispatchSimulated({
      customerId,
      recipientAddress: funeralCase.customerMobile,
      channel: "SMS",
      templateType: "BOOKING_CONFIRMATION",
      subject: `Funeral Case ${funeralCase.caseNumber} Opened`,
      messageBody: `MCC EternaCare: Your inquiry has been converted to Active Case ${funeralCase.caseNumber} for ${funeralCase.deceasedFullName} (${funeralCase.packageName}).`,
      relatedEntityType: "FUNERAL_CASE",
      relatedEntityRef: funeralCase.caseNumber,
    });

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: "INQUIRY_CONVERTED_TO_CASE",
      entityTable: "funeral_cases",
      entityRef: funeralCase.caseNumber,
      details: { inquiryId, deceasedFullName, packageId },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json(
      { ok: true, funeralCase, inquiry: updatedInquiry },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
