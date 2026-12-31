import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  ValidationError,
  handleApiError,
  optionalString,
  requirePositiveInt,
} from "@/lib/validations/validators";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-01", "ACT-02", "ACT-04", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const repos = getRepositories();
    if (auth.session.user.actorCode === "ACT-01") {
      if (!auth.session.customerId) {
        return NextResponse.json({ ok: true, reservations: [] });
      }
      const reservations = await repos.products.listReservations(
        auth.session.customerId
      );
      return NextResponse.json({ ok: true, reservations });
    }

    const customerIdParam = request.nextUrl.searchParams.get("customerId");
    const reservations = await repos.products.listReservations(
      customerIdParam ? Number(customerIdParam) : undefined
    );
    return NextResponse.json({ ok: true, reservations });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-01", "ACT-02", "ACT-04", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as Record<string, unknown>;
    const productId = requirePositiveInt(body.productId, "Memorial product");
    const quantity = body.quantity
      ? requirePositiveInt(body.quantity, "Quantity")
      : 1;
    const inscriptionNotes = optionalString(body.inscriptionNotes, 255);

    const repos = getRepositories();
    const customerId =
      auth.session.user.actorCode === "ACT-01"
        ? auth.session.customerId
        : body.customerId
          ? Number(body.customerId)
          : auth.session.customerId;

    if (!customerId) {
      throw new ValidationError(
        "A linked customer profile is required to place a product reservation."
      );
    }

    // Automatically link to customer's active funeral case or pre-need contract if not specified
    let caseId = body.caseId ? Number(body.caseId) : null;
    let contractId = body.contractId ? Number(body.contractId) : null;
    if (!caseId && !contractId) {
      const activeCases = await repos.funeralCases.listCases({ customerId });
      if (activeCases.length) {
        caseId = activeCases[0].caseId;
      } else {
        const contracts = await repos.preNeed.listContracts(customerId);
        if (contracts.length) contractId = contracts[0].contractId;
      }
    }

    const result = await repos.products.reserveProductTransactional({
      productId,
      customerId,
      caseId,
      contractId,
      quantity,
      inscriptionNotes,
      actorName: auth.session.user.fullName,
      actorUserId: auth.session.user.userId,
    });

    if (!result.ok) {
      await repos.auditLogs.appendAuditLog({
        userId: auth.session.user.userId,
        actorName: auth.session.user.fullName,
        actorCode: auth.session.user.actorCode,
        actionCode: "RESERVATION_CONFLICT_TC08",
        entityTable: "product_reservations",
        entityRef: `PROD-${productId}`,
        details: {
          requestedQty: quantity,
          suggestedAlternatives: result.alternatives.map((a) => a.sku),
        },
        ipAddress: extractClientIp(request),
      });

      return NextResponse.json(
        {
          ok: false,
          code: "ERR_LAST_UNIT_CONFLICT",
          error:
            "Last-Unit Conflict: This item was just reserved or has insufficient available stock. Please select one of the available alternatives below.",
          alternatives: result.alternatives,
        },
        { status: 409 }
      );
    }

    const customer = await repos.customers.findById(customerId);
    if (customer) {
      await repos.notifications.enqueueAndDispatchSimulated({
        customerId,
        recipientAddress: customer.mobileNo,
        channel: "IN_APP",
        templateType: "ORDER_UPDATE",
        subject: `Memorial Hold Confirmed (${result.reservation.reservationCode})`,
        messageBody: `${result.reservation.productName} (${result.reservation.sku}) is now reserved under ${result.reservation.reservationCode}.`,
        relatedEntityType: "PRODUCT_RESERVATION",
        relatedEntityRef: result.reservation.reservationCode,
      });
    }

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: "MEMORIAL_PRODUCT_RESERVED",
      entityTable: "product_reservations",
      entityRef: result.reservation.reservationCode,
      details: {
        sku: result.reservation.sku,
        quantity,
        inscriptionNotes,
      },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json(
      { ok: true, reservation: result.reservation },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
