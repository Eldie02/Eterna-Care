import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  handleApiError,
  requirePositiveInt,
} from "@/lib/validations/validators";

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

    const contract = /^\d+$/.test(id)
      ? await repos.preNeed.findContractById(Number(id))
      : await repos.preNeed.findContractByNumber(id);

    if (!contract) {
      return NextResponse.json(
        { ok: false, code: "ERR_NOT_FOUND", error: "Contract not found." },
        { status: 404 }
      );
    }

    if (
      auth.session.user.actorCode === "ACT-01" &&
      contract.customerId !== auth.session.customerId
    ) {
      return NextResponse.json(
        { ok: false, code: "ERR_FORBIDDEN", error: "Access denied." },
        { status: 403 }
      );
    }

    const installments = await repos.preNeed.listInstallments(
      contract.contractId
    );

    return NextResponse.json({ ok: true, contract, installments });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-01", "ACT-02", "ACT-03", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const contractId = requirePositiveInt(Number(id), "Contract ID");
    const repos = getRepositories();
    const contract = await repos.preNeed.findContractById(contractId);
    if (!contract) {
      return NextResponse.json(
        { ok: false, code: "ERR_NOT_FOUND", error: "Contract not found." },
        { status: 404 }
      );
    }

    if (
      auth.session.user.actorCode === "ACT-01" &&
      contract.customerId !== auth.session.customerId
    ) {
      return NextResponse.json(
        { ok: false, code: "ERR_FORBIDDEN", error: "Access denied." },
        { status: 403 }
      );
    }

    const body = (await request.json()) as Record<string, unknown>;

    if (typeof body.remindersEnabled === "boolean") {
      await repos.preNeed.setRemindersEnabled(
        contractId,
        body.remindersEnabled
      );
    }

    if (body.agreementDocumentId) {
      const docId = requirePositiveInt(
        body.agreementDocumentId,
        "Agreement document ID"
      );
      await repos.preNeed.attachAgreementDocument(contractId, docId);
    }

    const updated = await repos.preNeed.findContractById(contractId);

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: "PRENEED_CONTRACT_UPDATED",
      entityTable: "pre_need_contracts",
      entityRef: contract.contractNumber,
      details: {
        remindersEnabled: updated?.remindersEnabled,
        agreementDocumentId: updated?.agreementDocumentId,
      },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ ok: true, contract: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
