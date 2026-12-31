import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  handleApiError,
  requireEnum,
  requirePositiveInt,
} from "@/lib/validations/validators";

const APPROVAL_STATES = ["APPROVED", "ON_HOLD", "REJECTED"] as const;

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-04", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const poId = requirePositiveInt(Number(id), "Purchase Order ID");
    const body = (await request.json()) as Record<string, unknown>;
    const approvalStatus = requireEnum(
      body.approvalStatus,
      APPROVAL_STATES,
      "Approval status"
    );

    const repos = getRepositories();
    const updated = await repos.purchaseOrders.updateApprovalStatus(
      poId,
      approvalStatus,
      auth.session.user.userId
    );

    if (!updated) {
      return NextResponse.json(
        { ok: false, code: "ERR_NOT_FOUND", error: "Purchase order not found." },
        { status: 404 }
      );
    }

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: `PO_${approvalStatus}`,
      entityTable: "purchase_orders",
      entityRef: updated.poNumber,
      details: {
        supplierName: updated.supplierName,
        totalCost: updated.totalCost,
      },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ ok: true, purchaseOrder: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
