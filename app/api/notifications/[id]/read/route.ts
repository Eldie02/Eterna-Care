import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { requireApiAuth } from "@/lib/auth/auth-service";
import {
  handleApiError,
  requirePositiveInt,
} from "@/lib/validations/validators";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(request);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const notificationId = requirePositiveInt(Number(id), "Notification ID");

    const customerScope =
      auth.session.user.actorCode === "ACT-01"
        ? auth.session.customerId ?? -1
        : undefined;

    await getRepositories().notifications.markAsRead(
      notificationId,
      customerScope
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
