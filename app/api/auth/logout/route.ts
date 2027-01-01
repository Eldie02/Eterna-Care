import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import {
  getAdminAuth,
  isFirebaseAdminConfigured,
} from "@/lib/firebase/admin";
import {
  clearAuthSessionCookie,
  extractClientIp,
  getSessionFromRequest,
} from "@/lib/auth/auth-service";
import { handleApiError } from "@/lib/validations/validators";

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    if (session) {
      const repos = getRepositories();
      await repos.users.revokeSession(session.sessionId);

      const firebaseUid =
        session.user.firebaseUid ||
        (await repos.users.findById(session.user.userId))?.firebaseUid ||
        null;

      if (firebaseUid && isFirebaseAdminConfigured()) {
        await getAdminAuth()
          .revokeRefreshTokens(firebaseUid)
          .catch(() => undefined);
      }

      await repos.auditLogs.appendAuditLog({
        userId: session.user.userId,
        actorName: session.user.fullName,
        actorCode: session.user.actorCode,
        actionCode: "AUTH_LOGOUT",
        entityTable: "user_sessions",
        entityRef: session.user.email,
        ipAddress: extractClientIp(request),
      });
    }

    const response = NextResponse.json({ ok: true });
    clearAuthSessionCookie(response);
    return response;
  } catch (err) {
    return handleApiError(err);
  }
}
