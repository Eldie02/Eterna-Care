import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { requireApiAuth } from "@/lib/auth/auth-service";
import { handleApiError } from "@/lib/validations/validators";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, { allowedActors: ["ACT-05"] });
    if (!auth.ok) return auth.response;

    const search = request.nextUrl.searchParams.get("search") || undefined;
    const actorCode = request.nextUrl.searchParams.get("actorCode") || undefined;
    const startDate = request.nextUrl.searchParams.get("startDate") || undefined;
    const endDate = request.nextUrl.searchParams.get("endDate") || undefined;

    const logs = await getRepositories().auditLogs.listAuditLogs({
      search,
      actorCode,
      startDate,
      endDate,
      limit: 200,
    });

    return NextResponse.json({ ok: true, logs });
  } catch (err) {
    return handleApiError(err);
  }
}
