import { NextResponse, type NextRequest } from "next/server";
import { requireApiAuth } from "@/lib/auth/auth-service";
import {
  generateSystemReport,
  type SupportedReportType,
} from "@/lib/services/report-service";
import {
  handleApiError,
  requireEnum,
} from "@/lib/validations/validators";
import type { ActorCode } from "@/types/domain";

const REPORT_TYPES: readonly SupportedReportType[] = [
  "sales",
  "aging",
  "chapels",
  "inventory",
  "audit",
];

function allowedActorsForReport(type: SupportedReportType): ActorCode[] {
  switch (type) {
    case "sales":
    case "aging":
      return ["ACT-03", "ACT-05"];
    case "chapels":
      return ["ACT-02", "ACT-05"];
    case "inventory":
      return ["ACT-04", "ACT-05"];
    case "audit":
      return ["ACT-05"];
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ type: string }> }
) {
  try {
    const { type: rawType } = await context.params;
    const reportType = requireEnum(rawType, REPORT_TYPES, "Report type");

    const auth = await requireApiAuth(request, {
      allowedActors: allowedActorsForReport(reportType),
    });
    if (!auth.ok) return auth.response;

    const startDate = request.nextUrl.searchParams.get("startDate") || undefined;
    const endDate = request.nextUrl.searchParams.get("endDate") || undefined;
    const search = request.nextUrl.searchParams.get("search") || undefined;
    const format = request.nextUrl.searchParams.get("format") || "json";

    const report = await generateSystemReport({
      type: reportType,
      startDate,
      endDate,
      search,
    });

    if (format === "csv") {
      const filename = `eternacare-${reportType}-report-${new Date().toISOString().slice(0, 10)}.csv`;
      return new NextResponse(report.csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Cache-Control": "no-store",
        },
      });
    }

    return NextResponse.json({
      ok: true,
      reportType,
      title: report.title,
      summary: report.summary,
      rows: report.rows,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
