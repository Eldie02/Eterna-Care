import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { requireApiAuth } from "@/lib/auth/auth-service";
import { handleApiError } from "@/lib/validations/validators";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request);
    if (!auth.ok) return auth.response;

    const chapels = await getRepositories().chapels.listChapels();
    return NextResponse.json({ ok: true, chapels });
  } catch (err) {
    return handleApiError(err);
  }
}
