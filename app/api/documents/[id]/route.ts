import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { getStorageProvider } from "@/lib/storage/storage-provider";
import { requireApiAuth } from "@/lib/auth/auth-service";
import {
  handleApiError,
  requirePositiveInt,
} from "@/lib/validations/validators";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(request);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const documentId = requirePositiveInt(Number(id), "Document ID");
    const repos = getRepositories();
    const doc = await repos.notifications.findDocumentById(documentId);

    if (!doc) {
      return NextResponse.json(
        { ok: false, code: "ERR_NOT_FOUND", error: "Document not found." },
        { status: 404 }
      );
    }

    if (auth.session.user.actorCode === "ACT-01") {
      const custId = auth.session.customerId;
      let permitted = false;
      if (custId) {
        if (doc.ownerType === "CUSTOMER" && doc.ownerId === custId) {
          permitted = true;
        } else if (doc.ownerType === "PRE_NEED_CONTRACT") {
          const contract = await repos.preNeed.findContractById(doc.ownerId);
          permitted = Boolean(contract && contract.customerId === custId);
        } else if (doc.ownerType === "FUNERAL_CASE") {
          const fc = await repos.funeralCases.findCaseById(doc.ownerId);
          permitted = Boolean(fc && fc.customerId === custId);
        }
      }
      if (!permitted) {
        return NextResponse.json(
          { ok: false, code: "ERR_FORBIDDEN", error: "Access denied." },
          { status: 403 }
        );
      }
    }

    const buffer = await getStorageProvider().readStoredFile(
      doc.storedFilename
    );
    const inline = request.nextUrl.searchParams.get("inline") === "true";

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": doc.mimeType,
        "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${doc.originalFilename.replace(/"/g, "")}"`,
        "Content-Length": String(buffer.byteLength),
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
