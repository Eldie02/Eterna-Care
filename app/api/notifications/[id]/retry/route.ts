import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  handleApiError,
  requirePositiveInt,
} from "@/lib/validations/validators";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-02", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const notificationId = requirePositiveInt(Number(id), "Notification ID");
    let simulateHttp503Again = false;
    try {
      const body = (await request.json()) as Record<string, unknown>;
      simulateHttp503Again = Boolean(body?.simulateHttp503Again);
    } catch {
      simulateHttp503Again = false;
    }

    const repos = getRepositories();
    const updated = await repos.notifications.retryNotification(
      notificationId,
      { simulateHttp503Again }
    );

    if (!updated) {
      return NextResponse.json(
        { ok: false, code: "ERR_NOT_FOUND", error: "Notification not found." },
        { status: 404 }
      );
    }

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: "NOTIFICATION_RETRY_ATTEMPTED",
      entityTable: "notifications",
      entityRef: `NTF-${notificationId}`,
      details: {
        attemptCount: updated.attemptCount,
        deliveryStatus: updated.deliveryStatus,
        lastHttpCode: updated.lastHttpCode,
      },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ ok: true, notification: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
