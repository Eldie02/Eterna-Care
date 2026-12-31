import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  handleApiError,
  requireEmail,
  requirePhone,
  requirePositiveInt,
  requireString,
} from "@/lib/validations/validators";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(request);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const customerId = requirePositiveInt(Number(id), "Customer ID");
    if (
      auth.session.user.actorCode === "ACT-01" &&
      auth.session.customerId !== customerId
    ) {
      return NextResponse.json(
        { ok: false, code: "ERR_FORBIDDEN", error: "Access denied." },
        { status: 403 }
      );
    }

    const repos = getRepositories();
    const customer = await repos.customers.findById(customerId);
    if (!customer) {
      return NextResponse.json(
        { ok: false, code: "ERR_NOT_FOUND", error: "Customer not found." },
        { status: 404 }
      );
    }

    const [cases, contracts, payments, reservations] = await Promise.all([
      repos.funeralCases.listCases({ customerId }),
      repos.preNeed.listContracts(customerId),
      repos.payments.listPayments({ customerId }),
      repos.products.listReservations(customerId),
    ]);

    return NextResponse.json({
      ok: true,
      customer,
      cases,
      contracts,
      payments,
      reservations,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(request);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const customerId = requirePositiveInt(Number(id), "Customer ID");
    if (
      auth.session.user.actorCode === "ACT-01" &&
      auth.session.customerId !== customerId
    ) {
      return NextResponse.json(
        { ok: false, code: "ERR_FORBIDDEN", error: "Access denied." },
        { status: 403 }
      );
    }

    const body = (await request.json()) as Record<string, unknown>;
    const fullName = requireString(body.fullName, "Full name", 150);
    const email = requireEmail(body.email);
    const mobileNo = requirePhone(body.mobileNo);
    const addressBarangay = requireString(body.addressBarangay, "Barangay", 160);
    const cityMunicipality = requireString(
      body.cityMunicipality || "Mati City, Davao Oriental",
      "City / Municipality",
      120
    );

    const repos = getRepositories();
    const updated = await repos.customers.updateCustomer(customerId, {
      fullName,
      email,
      mobileNo,
      addressBarangay,
      cityMunicipality,
    });

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: "CUSTOMER_PROFILE_UPDATED",
      entityTable: "customers",
      entityRef: `CUST-${customerId}`,
      details: { fullName, mobileNo, addressBarangay },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ ok: true, customer: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
