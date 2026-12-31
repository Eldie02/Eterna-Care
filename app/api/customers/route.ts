import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  handleApiError,
  optionalString,
  requireEmail,
  requirePhone,
  requireString,
} from "@/lib/validations/validators";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request);
    if (!auth.ok) return auth.response;

    const repos = getRepositories();
    if (auth.session.user.actorCode === "ACT-01") {
      const own = auth.session.customerId
        ? await repos.customers.findById(auth.session.customerId)
        : await repos.customers.findByUserId(auth.session.user.userId);
      return NextResponse.json({
        ok: true,
        customers: own ? [own] : [],
      });
    }

    const search = request.nextUrl.searchParams.get("search") || undefined;
    const customers = await repos.customers.listCustomers(search);
    return NextResponse.json({ ok: true, customers });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-02", "ACT-03", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as Record<string, unknown>;
    const fullName = requireString(body.fullName, "Customer full name", 150);
    const email = requireEmail(body.email);
    const mobileNo = requirePhone(body.mobileNo);
    const addressBarangay =
      optionalString(body.addressBarangay, 160) || "Brgy. Menzi";
    const cityMunicipality =
      optionalString(body.cityMunicipality, 120) || "Mati City, Davao Oriental";

    const repos = getRepositories();
    const customer = await repos.customers.createCustomer({
      fullName,
      email,
      mobileNo,
      addressBarangay,
      cityMunicipality,
      createdBy: auth.session.user.userId,
    });

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: "CUSTOMER_CREATED",
      entityTable: "customers",
      entityRef: `CUST-${customer.customerId}`,
      details: { fullName, email, mobileNo },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ ok: true, customer }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
