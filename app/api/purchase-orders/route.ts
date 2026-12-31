import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  ValidationError,
  handleApiError,
  optionalString,
  requireIsoDate,
  requirePositiveInt,
  requirePositiveNumber,
  requireString,
} from "@/lib/validations/validators";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-04", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const purchaseOrders =
      await getRepositories().purchaseOrders.listPurchaseOrders();
    return NextResponse.json({ ok: true, purchaseOrders });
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
    const supplierId = requirePositiveInt(body.supplierId, "Supplier");
    const expectedDelivery = requireIsoDate(
      body.expectedDelivery,
      "Expected delivery date"
    );

    if (!Array.isArray(body.items) || body.items.length === 0) {
      throw new ValidationError(
        "Purchase order must contain at least one line item."
      );
    }

    const items = body.items.map((raw, idx) => {
      const it = raw as Record<string, unknown>;
      return {
        productId: it.productId ? Number(it.productId) : null,
        sku: requireString(it.sku, `Item #${idx + 1} SKU`, 40),
        itemDescription: requireString(
          it.itemDescription,
          `Item #${idx + 1} description`,
          200
        ),
        orderedQty: requirePositiveInt(
          it.orderedQty,
          `Item #${idx + 1} ordered quantity`
        ),
        unitCost: requirePositiveNumber(
          it.unitCost,
          `Item #${idx + 1} unit cost`
        ),
      };
    });

    const repos = getRepositories();
    const created = await repos.purchaseOrders.createPurchaseOrder({
      supplierId,
      expectedDelivery,
      notes: optionalString(body.notes, 255),
      createdBy: auth.session.user.userId,
      items,
    });

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: "PURCHASE_ORDER_CREATED",
      entityTable: "purchase_orders",
      entityRef: created.poNumber,
      details: {
        supplierName: created.supplierName,
        totalCost: created.totalCost,
      },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json(
      { ok: true, purchaseOrder: created },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
