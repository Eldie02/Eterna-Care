import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { requireApiAuth } from "@/lib/auth/auth-service";
import { handleApiError } from "@/lib/validations/validators";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-01", "ACT-02", "ACT-03", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const repos = getRepositories();

    const receipt = /^\d+$/.test(id)
      ? await repos.payments.findReceiptById(Number(id))
      : await repos.payments.findReceiptByNumber(id);

    if (!receipt) {
      return NextResponse.json(
        {
          ok: false,
          code: "ERR_NOT_FOUND",
          error: "Official Receipt not found.",
        },
        { status: 404 }
      );
    }

    if (
      auth.session.user.actorCode === "ACT-01" &&
      receipt.customerId !== auth.session.customerId
    ) {
      return NextResponse.json(
        { ok: false, code: "ERR_FORBIDDEN", error: "Access denied." },
        { status: 403 }
      );
    }

    return NextResponse.json({ ok: true, receipt });
  } catch (err) {
    return handleApiError(err);
  }
}
