import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import { handleApiError } from "@/lib/validations/validators";

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-03", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const repos = getRepositories();
    const { syncedCount } = await repos.payments.syncPendingPaymentsToXero();

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: "XERO_JOURNAL_BATCH_SYNCED_SIM",
      entityTable: "payments",
      entityRef: `BATCH-${syncedCount}`,
      details: {
        syncedCount,
        note: "Simulated Xero OAuth 2.0 accounting journal batch sync",
      },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ ok: true, syncedCount });
  } catch (err) {
    return handleApiError(err);
  }
}
