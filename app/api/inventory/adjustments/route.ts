import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  ValidationError,
  handleApiError,
  optionalString,
  requireEnum,
  requirePositiveInt,
} from "@/lib/validations/validators";
import type { StockReasonCode } from "@/types/domain";

const MOVEMENT_TYPES = [
  "STOCK_IN",
  "STOCK_OUT",
  "MANUAL_ADJUSTMENT",
] as const;

const REASON_CODES: readonly StockReasonCode[] = [
  "Transit Damage",
  "Spoilage",
  "Recount",
  "Inventory Correction",
  "Lost or Missing Item",
  "Supplier Delivery",
  "Customer Reservation",
  "Other",
];

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-04", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const productIdParam = request.nextUrl.searchParams.get("productId");
    const adjustments = await getRepositories().inventory.listAdjustments(
      productIdParam ? Number(productIdParam) : undefined
    );
    return NextResponse.json({ ok: true, adjustments });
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
    const productId = requirePositiveInt(body.productId, "Product");
    const movementType = requireEnum(
      body.movementType,
      MOVEMENT_TYPES,
      "Movement type"
    );

    if (typeof body.reasonCode !== "string" || !body.reasonCode.trim()) {
      throw new ValidationError(
        "A reason code (e.g., Transit Damage, Recount, Spoilage) is mandatory for every stock adjustment.",
        "ERR_REASON_REQUIRED",
        400
      );
    }
    const reasonCode = requireEnum(
      body.reasonCode,
      REASON_CODES,
      "Stock adjustment reason"
    );

    const rawQty = Number(body.adjustmentQty);
    if (!Number.isInteger(rawQty) || rawQty === 0) {
      throw new ValidationError(
        "Adjustment quantity must be a non-zero integer."
      );
    }

    const repos = getRepositories();
    const { product, adjustment } =
      await repos.inventory.adjustStockTransactional({
        productId,
        adjustmentQty: rawQty,
        movementType,
        reasonCode,
        notes: optionalString(body.notes, 255),
        adjustedBy: auth.session.user.userId,
        adjustedByName: auth.session.user.fullName,
      });

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: "INVENTORY_ADJUSTED_TC09",
      entityTable: "stock_adjustments",
      entityRef: product.sku,
      details: {
        movementType,
        reasonCode,
        previousQty: adjustment.previousQty,
        adjustmentQty: adjustment.adjustmentQty,
        newQty: adjustment.newQty,
      },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json(
      { ok: true, product, adjustment },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
