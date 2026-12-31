import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  ValidationError,
  handleApiError,
  requireIsoDate,
  requirePositiveInt,
  requireString,
} from "@/lib/validations/validators";

/**
 * Module G: Structured CSV Import for Philippine regional suppliers that do not expose a public REST API.
 * Expected CSV columns: sku,item_description,ordered_qty,unit_cost
 */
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
    const csvText = requireString(body.csvText, "CSV content", 20000);

    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (!lines.length) {
      throw new ValidationError("CSV import payload is empty.");
    }

    const startIdx = lines[0].toLowerCase().startsWith("sku,") ? 1 : 0;
    const items: Array<{
      sku: string;
      itemDescription: string;
      orderedQty: number;
      unitCost: number;
    }> = [];

    for (let i = startIdx; i < lines.length; i += 1) {
      const cols = lines[i].split(",").map((c) => c.trim());
      if (cols.length < 4) {
        throw new ValidationError(
          `CSV row ${i + 1} must contain 4 columns: sku,item_description,ordered_qty,unit_cost`
        );
      }
      const [sku, itemDescription, qtyStr, costStr] = cols;
      const orderedQty = Number(qtyStr);
      const unitCost = Number(costStr);
      if (
        !sku ||
        !itemDescription ||
        !Number.isInteger(orderedQty) ||
        orderedQty <= 0 ||
        !Number.isFinite(unitCost) ||
        unitCost <= 0
      ) {
        throw new ValidationError(`Invalid values in CSV row ${i + 1}.`);
      }
      items.push({
        sku,
        itemDescription,
        orderedQty,
        unitCost: Number(unitCost.toFixed(2)),
      });
    }

    if (!items.length) {
      throw new ValidationError("CSV contained header row only (no line items).");
    }

    const repos = getRepositories();
    const po = await repos.purchaseOrders.createPurchaseOrder({
      supplierId,
      expectedDelivery,
      notes: "Imported via Structured Supplier CSV Batch",
      createdBy: auth.session.user.userId,
      items,
    });

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: "SUPPLIER_CSV_PO_IMPORTED",
      entityTable: "purchase_orders",
      entityRef: po.poNumber,
      details: { supplierId, itemCount: items.length, totalCost: po.totalCost },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json(
      { ok: true, purchaseOrder: po, importedRows: items.length },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
