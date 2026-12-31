import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { getStorageProvider } from "@/lib/storage/storage-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  ValidationError,
  handleApiError,
  requireEnum,
} from "@/lib/validations/validators";

const OWNER_TYPES = [
  "PRE_NEED_CONTRACT",
  "FUNERAL_CASE",
  "CUSTOMER",
] as const;

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request);
    if (!auth.ok) return auth.response;

    const ownerTypeParam = request.nextUrl.searchParams.get("ownerType");
    const ownerIdParam = request.nextUrl.searchParams.get("ownerId");

    const ownerType =
      ownerTypeParam &&
      OWNER_TYPES.includes(ownerTypeParam as (typeof OWNER_TYPES)[number])
        ? (ownerTypeParam as (typeof OWNER_TYPES)[number])
        : undefined;
    const ownerId = ownerIdParam ? Number(ownerIdParam) : undefined;

    const repos = getRepositories();
    let documents = await repos.notifications.listDocuments(ownerType, ownerId);

    if (auth.session.user.actorCode === "ACT-01") {
      const custId = auth.session.customerId;
      if (!custId) return NextResponse.json({ ok: true, documents: [] });
      const [contracts, cases] = await Promise.all([
        repos.preNeed.listContracts(custId),
        repos.funeralCases.listCases({ customerId: custId }),
      ]);
      const contractIds = new Set(contracts.map((c) => c.contractId));
      const caseIds = new Set(cases.map((c) => c.caseId));
      documents = documents.filter(
        (d) =>
          (d.ownerType === "CUSTOMER" && d.ownerId === custId) ||
          (d.ownerType === "PRE_NEED_CONTRACT" && contractIds.has(d.ownerId)) ||
          (d.ownerType === "FUNERAL_CASE" && caseIds.has(d.ownerId))
      );
    }

    return NextResponse.json({ ok: true, documents });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request);
    if (!auth.ok) return auth.response;

    const formData = await request.formData();
    const fileEntry = formData.get("file");
    if (!(fileEntry instanceof File)) {
      throw new ValidationError("Multipart form field 'file' is required.");
    }

    const ownerTypeRaw = String(formData.get("ownerType") || "PRE_NEED_CONTRACT");
    const ownerType = requireEnum(ownerTypeRaw, OWNER_TYPES, "Owner type");
    const ownerIdRaw = Number(formData.get("ownerId") || 0);
    const ownerId = Number.isInteger(ownerIdRaw) && ownerIdRaw >= 0 ? ownerIdRaw : 0;

    const repos = getRepositories();

    // Enforce ownership for ACT-01 family uploads
    if (auth.session.user.actorCode === "ACT-01") {
      if (!auth.session.customerId) {
        return NextResponse.json(
          { ok: false, code: "ERR_FORBIDDEN", error: "Customer profile missing." },
          { status: 403 }
        );
      }
      if (ownerType === "CUSTOMER" && ownerId !== auth.session.customerId) {
        return NextResponse.json(
          { ok: false, code: "ERR_FORBIDDEN", error: "Access denied." },
          { status: 403 }
        );
      }
      if (ownerType === "PRE_NEED_CONTRACT" && ownerId > 0) {
        const contract = await repos.preNeed.findContractById(ownerId);
        if (!contract || contract.customerId !== auth.session.customerId) {
          return NextResponse.json(
            { ok: false, code: "ERR_FORBIDDEN", error: "Access denied." },
            { status: 403 }
          );
        }
      }
    }

    const storage = getStorageProvider();
    const saved = await storage.saveUploadedFile(fileEntry);

    const document = await repos.notifications.createDocumentRecord({
      ownerType,
      ownerId,
      originalFilename: saved.originalFilename,
      storedFilename: saved.storedFilename,
      mimeType: saved.mimeType,
      sizeBytes: saved.sizeBytes,
      storageProvider: saved.storageProvider,
      uploadedBy: auth.session.user.userId,
    });

    if (ownerType === "PRE_NEED_CONTRACT" && ownerId > 0) {
      await repos.preNeed.attachAgreementDocument(ownerId, document.documentId);
    }

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: "DOCUMENT_UPLOADED",
      entityTable: "documents",
      entityRef: `DOC-${document.documentId}`,
      details: {
        originalFilename: document.originalFilename,
        mimeType: document.mimeType,
        sizeBytes: document.sizeBytes,
        ownerType,
        ownerId,
      },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ ok: true, document }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
