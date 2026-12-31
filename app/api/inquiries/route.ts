import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import {
  extractClientIp,
  getSessionFromRequest,
  requireApiAuth,
} from "@/lib/auth/auth-service";
import {
  handleApiError,
  optionalString,
  requireEnum,
  requirePhone,
  requireString,
} from "@/lib/validations/validators";
import type { InquiryStatus, InquiryType } from "@/types/domain";

const INQUIRY_TYPES: readonly InquiryType[] = [
  "IMMEDIATE_AT_NEED",
  "PACKAGE_QUOTE",
  "PRE_NEED_INQUIRY",
  "GENERAL",
];

const INQUIRY_STATUSES: readonly InquiryStatus[] = [
  "NEW",
  "CONTACTED",
  "CONVERTED",
  "CLOSED",
];

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-01", "ACT-02", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const statusParam = request.nextUrl.searchParams.get("status");
    const status =
      statusParam && INQUIRY_STATUSES.includes(statusParam as InquiryStatus)
        ? (statusParam as InquiryStatus)
        : undefined;

    const repos = getRepositories();
    let inquiries = await repos.customers.listInquiries(status);
    if (auth.session.user.actorCode === "ACT-01") {
      inquiries = inquiries.filter(
        (i) => i.customerId === auth.session.customerId
      );
    }

    return NextResponse.json({ ok: true, inquiries });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    const body = (await request.json()) as Record<string, unknown>;

    const contactName = requireString(body.contactName, "Contact name", 150);
    const contactPhone = requirePhone(body.contactPhone);
    const contactEmail = optionalString(body.contactEmail, 160);
    const inquiryType = body.inquiryType
      ? requireEnum(body.inquiryType, INQUIRY_TYPES, "Inquiry type")
      : "IMMEDIATE_AT_NEED";
    const preferredPackageId = body.preferredPackageId
      ? Number(body.preferredPackageId)
      : null;
    const preferredChapelName = optionalString(body.preferredChapelName, 140);
    const estimatedAmount =
      body.estimatedAmount !== undefined && body.estimatedAmount !== null
        ? Number(body.estimatedAmount)
        : null;
    const notes = optionalString(body.notes, 800);

    const repos = getRepositories();
    const customerId =
      session?.customerId ??
      (body.customerId ? Number(body.customerId) : null);

    const inquiry = await repos.customers.createInquiry({
      customerId,
      contactName,
      contactPhone,
      contactEmail: contactEmail || session?.user.email || null,
      inquiryType,
      preferredPackageId,
      preferredChapelName,
      estimatedAmount,
      notes,
    });

    await repos.notifications.enqueueAndDispatchSimulated({
      customerId,
      recipientAddress: contactPhone,
      channel: "SMS",
      templateType: "BOOKING_CONFIRMATION",
      subject: `Service Inquiry #${inquiry.inquiryId} Received`,
      messageBody: `MCC EternaCare Menzi Desk received your ${inquiryType.replace(/_/g, " ").toLowerCase()} request for ${contactName}. An Intake Coordinator will contact you shortly.`,
      relatedEntityType: "CUSTOMER_INQUIRY",
      relatedEntityRef: `INQ-${inquiry.inquiryId}`,
    });

    await repos.auditLogs.appendAuditLog({
      userId: session?.user.userId ?? null,
      actorName: session?.user.fullName || contactName,
      actorCode: session?.user.actorCode || "ACT-01",
      actionCode: "INQUIRY_SUBMITTED",
      entityTable: "customer_inquiries",
      entityRef: `INQ-${inquiry.inquiryId}`,
      details: { inquiryType, preferredChapelName, estimatedAmount },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ ok: true, inquiry }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
