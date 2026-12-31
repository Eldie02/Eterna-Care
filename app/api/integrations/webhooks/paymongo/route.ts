import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  buildPaymongoSignatureHeader,
  processPaymongoWebhookRequest,
} from "@/lib/services/webhook-service";
import { handleApiError } from "@/lib/validations/validators";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, { allowedActors: ["ACT-05"] });
    if (!auth.ok) return auth.response;

    const events = await getRepositories().auditLogs.listWebhookEvents(50);
    return NextResponse.json({ ok: true, events });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const ipAddress = extractClientIp(request);
    const simMode = request.headers.get("x-eternacare-simulate-webhook");
    const rawBody = await request.text();

    let signatureHeader = request.headers.get("paymongo-signature");

    // Admin Console Server-Side Webhook Simulator (never exposes PAYMONGO_WEBHOOK_SECRET to frontend)
    if (simMode === "valid" || simMode === "tampered") {
      const auth = await requireApiAuth(request, { allowedActors: ["ACT-05"] });
      if (!auth.ok) return auth.response;

      signatureHeader = buildPaymongoSignatureHeader(rawBody, {
        tamperSignature: simMode === "tampered",
      });
    }

    const result = await processPaymongoWebhookRequest({
      rawBody,
      signatureHeader,
      ipAddress,
    });

    return NextResponse.json(
      {
        ok: result.ok,
        code: result.code,
        message: result.message,
        eventRecordId: result.eventRecordId,
      },
      { status: result.httpStatus }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
