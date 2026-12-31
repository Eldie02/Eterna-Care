import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  handleApiError,
  requireEnum,
  requirePositiveInt,
} from "@/lib/validations/validators";

const VERIFY_STATES = ["VERIFIED", "VOIDED"] as const;

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-03", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const paymentId = requirePositiveInt(Number(id), "Payment ID");
    const body = (await request.json()) as Record<string, unknown>;
    const verificationStatus = requireEnum(
      body.verificationStatus,
      VERIFY_STATES,
      "Verification status"
    );

    const repos = getRepositories();
    const updated = await repos.payments.verifyPaymentStatus(
      paymentId,
      verificationStatus
    );
    if (!updated) {
      return NextResponse.json(
        { ok: false, code: "ERR_NOT_FOUND", error: "Payment not found." },
        { status: 404 }
      );
    }

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: `PAYMENT_${verificationStatus}`,
      entityTable: "payments",
      entityRef: updated.receiptNumber || `PAY-${paymentId}`,
      details: { amount: updated.amount, payerName: updated.payerName },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ ok: true, payment: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
