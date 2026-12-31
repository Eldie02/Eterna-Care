import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { getSessionFromRequest } from "@/lib/auth/auth-service";
import { handleApiError } from "@/lib/validations/validators";

export async function GET(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session) {
      return NextResponse.json(
        { ok: false, authenticated: false, user: null, customer: null },
        { status: 401 }
      );
    }

    const repos = getRepositories();
    const customer = session.customerId
      ? await repos.customers.findById(session.customerId)
      : await repos.customers.findByUserId(session.user.userId);

    return NextResponse.json({
      ok: true,
      authenticated: true,
      user: session.user,
      customer,
      expiresAt: session.expiresAt,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
