import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  buildPreNeedSchedule,
  normalizeContractReference,
} from "@/lib/services/pre-need-service";
import {
  handleApiError,
  optionalString,
  requireIsoDate,
  requireNonNegativeNumber,
  requirePositiveInt,
  requirePositiveNumber,
} from "@/lib/validations/validators";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-01", "ACT-02", "ACT-03", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const repos = getRepositories();
    const customerFilter =
      auth.session.user.actorCode === "ACT-01"
        ? auth.session.customerId ?? -1
        : request.nextUrl.searchParams.get("customerId")
          ? Number(request.nextUrl.searchParams.get("customerId"))
          : undefined;

    if (customerFilter === -1) {
      return NextResponse.json({ ok: true, contracts: [] });
    }

    const contracts = await repos.preNeed.listContracts(customerFilter);
    const includeInstallments =
      request.nextUrl.searchParams.get("includeInstallments") === "true";

    if (includeInstallments && contracts.length > 0) {
      const installmentsByContract: Record<number, unknown> = {};
      for (const c of contracts) {
        installmentsByContract[c.contractId] =
          await repos.preNeed.listInstallments(c.contractId);
      }
      return NextResponse.json({
        ok: true,
        contracts,
        installmentsByContract,
      });
    }

    return NextResponse.json({ ok: true, contracts });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-02", "ACT-03", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as Record<string, unknown>;
    const contractNumber = normalizeContractReference(
      optionalString(body.contractNumber, 60)
    );
    const customerId = requirePositiveInt(body.customerId, "Customer");
    const packageId = requirePositiveInt(body.packageId, "Funeral package");
    const termMonths = body.termMonths
      ? requirePositiveInt(body.termMonths, "Term months")
      : 36;
    const contractPrice = requirePositiveNumber(
      body.contractPrice,
      "Contract price"
    );
    const downpaymentAmount = requireNonNegativeNumber(
      body.downpaymentAmount ?? 0,
      "Downpayment amount"
    );
    const enrollmentDate = body.enrollmentDate
      ? requireIsoDate(body.enrollmentDate, "Enrollment date")
      : new Date().toISOString().slice(0, 10);
    const authorizedIssuer =
      optionalString(body.authorizedIssuer, 160) ||
      "Eternal Plans Philippines (IC-Authorized)";
    const agreementDocumentId = body.agreementDocumentId
      ? requirePositiveInt(body.agreementDocumentId, "Agreement document")
      : null;

    const repos = getRepositories();
    const pkg = await repos.funeralCases.findPackageById(packageId);
    const customer = await repos.customers.findById(customerId);
    if (!customer) {
      return NextResponse.json(
        { ok: false, code: "ERR_NOT_FOUND", error: "Customer not found." },
        { status: 404 }
      );
    }

    const planTitle =
      optionalString(body.planTitle, 160) ||
      `${pkg?.packageName || "Heritage Memorial"} ${termMonths}-Month Pre-Need Plan`;

    const schedule = buildPreNeedSchedule({
      contractPrice,
      downpaymentAmount,
      termMonths,
      enrollmentDate,
    });

    const contract = await repos.preNeed.enrollContractWithSchedule({
      contractNumber,
      customerId,
      packageId,
      authorizedIssuer,
      planTitle,
      termMonths,
      contractPrice,
      downpaymentAmount,
      enrollmentDate,
      maturityDate: schedule.maturityDate,
      agreementDocumentId,
      createdBy: auth.session.user.userId,
      scheduleRows: schedule.rows,
    });

    const installments = await repos.preNeed.listInstallments(
      contract.contractId
    );

    await repos.notifications.enqueueAndDispatchSimulated({
      customerId,
      recipientAddress: customer.email,
      channel: "EMAIL",
      templateType: "BOOKING_CONFIRMATION",
      subject: `Pre-Need Contract ${contract.contractNumber} Enrolled`,
      messageBody: `Dear ${customer.fullName}, your ${termMonths}-month Pre-Need administrative record (${contract.contractNumber}, total PHP ${contractPrice.toLocaleString("en-PH", { minimumFractionDigits: 2 })}) via ${authorizedIssuer} is now active in your EternaCare Family Portal.`,
      relatedEntityType: "PRE_NEED_CONTRACT",
      relatedEntityRef: contract.contractNumber,
    });

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: "PRENEED_CONTRACT_ENROLLED",
      entityTable: "pre_need_contracts",
      entityRef: contract.contractNumber,
      details: {
        customerId,
        termMonths,
        contractPrice,
        totalScheduled: schedule.totalScheduled,
        agreementDocumentId,
      },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json(
      {
        ok: true,
        contract,
        installments,
        scheduleSummary: {
          rowCount: installments.length,
          totalScheduled: schedule.totalScheduled,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
