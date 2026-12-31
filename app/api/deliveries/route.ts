import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  handleApiError,
  optionalString,
  requirePositiveInt,
  requireString,
} from "@/lib/validations/validators";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-04", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const poIdParam = request.nextUrl.searchParams.get("poId");
    const deliveries = await getRepositories().purchaseOrders.listDeliveries(
      poIdParam ? Number(poIdParam) : undefined
    );
    return NextResponse.json({ ok: true, deliveries });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-04", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as Record<string, unknown>;
    const poId = requirePositiveInt(body.poId, "Purchase Order");
    const poItemId = requirePositiveInt(body.poItemId, "Purchase Order Item");
    const receivedQty = requirePositiveInt(
      body.receivedQty,
      "Received quantity"
    );
    const deliveryReference = requireString(
      body.deliveryReference,
      "Delivery receipt reference",
      80
    );
    const notes = optionalString(body.notes, 255);

    const repos = getRepositories();
    const { purchaseOrder, delivery } =
      await repos.purchaseOrders.recordDeliveryTransactional({
        poId,
        poItemId,
        receivedQty,
        deliveryReference,
        notes,
        receivedBy: auth.session.user.userId,
        receivedByName: auth.session.user.fullName,
      });

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode:
        purchaseOrder.deliveryStatus === "PARTIAL"
          ? "PARTIAL_DELIVERY_RECORDED"
          : "FULL_DELIVERY_RECORDED",
      entityTable: "purchase_orders",
      entityRef: purchaseOrder.poNumber,
      details: {
        sku: delivery.sku,
        receivedQty,
        deliveryReference,
        deliveryStatus: purchaseOrder.deliveryStatus,
      },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json(
      { ok: true, purchaseOrder, delivery },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
