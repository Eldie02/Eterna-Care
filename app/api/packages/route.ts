import { NextResponse, connection } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { handleApiError } from "@/lib/validations/validators";

export async function GET() {
  await connection();
  try {
    const packages = await getRepositories().funeralCases.listPackages();
    return NextResponse.json({ ok: true, packages });
  } catch (err) {
    return handleApiError(err);
  }
}
