import crypto from "node:crypto";
import { getRepositories } from "@/lib/db/database-provider";

function getPaymongoWebhookSecret(): string {
  return (
    process.env.PAYMONGO_WEBHOOK_SECRET ||
    "whsec_eternacare_sandbox_hmac_2026_mati"
  );
}

export function computePaymongoHmacHex(
  timestamp: string,
  rawBody: string,
  secret = getPaymongoWebhookSecret()
): string {
  return crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
}

export function buildPaymongoSignatureHeader(
  rawBody: string,
  options?: { tamperSignature?: boolean; timestamp?: string }
): string {
  const ts = options?.timestamp || String(Math.floor(Date.now() / 1000));
  if (options?.tamperSignature) {
    const fakeHex = crypto
      .createHmac("sha256", "forged_attacker_key_invalid")
      .update(`${ts}.${rawBody}`)
      .digest("hex");
    return `t=${ts},te=${fakeHex}`;
  }
  const validHex = computePaymongoHmacHex(ts, rawBody);
  return `t=${ts},te=${validHex}`;
}

export function verifyPaymongoSignatureHeader(
  signatureHeader: string | null,
  rawBody: string
): boolean {
  if (!signatureHeader) return false;
  const parts = Object.fromEntries(
    signatureHeader.split(",").map((segment) => {
      const [k, v] = segment.trim().split("=");
      return [k, v || ""];
    })
  );
  const ts = parts.t;
  const providedHex = parts.te || parts.li;
  if (!ts || !providedHex) return false;

  const expectedHex = computePaymongoHmacHex(ts, rawBody);
  const expectedBuf = Buffer.from(expectedHex, "utf8");
  const providedBuf = Buffer.from(providedHex, "utf8");
  if (expectedBuf.length !== providedBuf.length) return false;

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export async function processPaymongoWebhookRequest(input: {
  rawBody: string;
  signatureHeader: string | null;
  ipAddress: string;
}): Promise<{
  ok: boolean;
  httpStatus: 200 | 401;
  code: string;
  message: string;
  eventRecordId: number;
}> {
  const repos = getRepositories();
  const hmacValid = verifyPaymongoSignatureHeader(
    input.signatureHeader,
    input.rawBody
  );

  let eventType = "checkout_session.payment.paid";
  let externalEventId = `evt_pm_${Date.now()}`;
  try {
    const parsed = JSON.parse(input.rawBody) as {
      event?: string;
      id?: string;
      data?: { type?: string; id?: string };
    };
    eventType = parsed.event || parsed.data?.type || eventType;
    externalEventId = parsed.id || parsed.data?.id || externalEventId;
  } catch {
    eventType = "malformed_json_payload";
  }

  const httpStatus: 200 | 401 = hmacValid ? 200 : 401;
  const recorded = await repos.auditLogs.recordWebhookEvent({
    provider: "paymongo_v2",
    eventType,
    externalEventId,
    signatureHeader: input.signatureHeader || "MISSING_SIGNATURE_HEADER",
    hmacValid,
    httpStatusReturned: httpStatus,
    payloadJson: input.rawBody,
    ipAddress: input.ipAddress,
  });

  if (!hmacValid) {
    // TC-07: Reject tampered webhook with HTTP 401 and record immutable security audit log
    await repos.auditLogs.appendAuditLog({
      userId: null,
      actorName: "Webhook Security Guard",
      actorCode: "ACT-05",
      actionCode: "SECURITY_WEBHOOK_HMAC_REJECTED",
      entityTable: "webhook_events",
      entityRef: externalEventId,
      details: {
        httpStatus: 401,
        reason: "Invalid or tampered PayMongo HMAC-SHA256 signature",
        signatureHeader: (input.signatureHeader || "MISSING").slice(0, 64),
      },
      ipAddress: input.ipAddress,
    });

    return {
      ok: false,
      httpStatus: 401,
      code: "ERR_INVALID_WEBHOOK_HMAC",
      message:
        "HTTP 401 Unauthorized: Webhook HMAC-SHA256 signature verification failed. Security event logged.",
      eventRecordId: recorded.webhookId,
    };
  }

  await repos.auditLogs.appendAuditLog({
    userId: null,
    actorName: "PayMongo Webhook Verifier",
    actorCode: "ACT-05",
    actionCode: "WEBHOOK_HMAC_VERIFIED",
    entityTable: "webhook_events",
    entityRef: externalEventId,
    details: { httpStatus: 200, eventType },
    ipAddress: input.ipAddress,
  });

  return {
    ok: true,
    httpStatus: 200,
    code: "WEBHOOK_VERIFIED",
    message: "HTTP 200 OK: Webhook HMAC-SHA256 signature verified and recorded.",
    eventRecordId: recorded.webhookId,
  };
}
