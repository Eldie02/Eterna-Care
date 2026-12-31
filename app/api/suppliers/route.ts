import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  handleApiError,
  requireEmail,
  requireEnum,
  requirePhone,
  requireString,
} from "@/lib/validations/validators";
import type { SupplierIntegrationMode } from "@/types/domain";

const MODES: readonly SupplierIntegrationMode[] = [
  "Supplier Web Portal",
  "Structured CSV Import",
  "Secure Email PO",
];

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-04", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const suppliers = await getRepositories().suppliers.listSuppliers();
    return NextResponse.json({ ok: true, suppliers });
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
    const supplierCode = requireString(body.supplierCode, "Supplier code", 32);
    const supplierName = requireString(body.supplierName, "Supplier name", 160);
    const contactPerson = requireString(
      body.contactPerson,
      "Contact person",
      120
    );
    const email = requireEmail(body.email, "Supplier email");
    const phone = requirePhone(body.phone, "Supplier phone");
    const address = requireString(body.address, "Supplier address", 220);
    const integrationMode = requireEnum(
      body.integrationMode || "Structured CSV Import",
      MODES,
      "Integration mode"
    );

    const repos = getRepositories();
    const supplier = await repos.suppliers.createSupplier({
      supplierCode,
      supplierName,
      contactPerson,
      email,
      phone,
      address,
      integrationMode,
    });

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: "SUPPLIER_REGISTERED",
      entityTable: "suppliers",
      entityRef: supplier.supplierCode,
      details: { supplierName, integrationMode },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ ok: true, supplier }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
