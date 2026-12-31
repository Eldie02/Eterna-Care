import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  ValidationError,
  handleApiError,
  optionalString,
  requireEnum,
  requirePositiveInt,
  requirePositiveNumber,
  requireString,
} from "@/lib/validations/validators";
import type { PaymentChannel } from "@/types/domain";

const CHANNELS: readonly PaymentChannel[] = [
  "CASH",
  "CHECK",
  "QR_PH",
  "GCASH",
  "MAYA",
  "CARD",
];

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-01", "ACT-02", "ACT-03", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const repos = getRepositories();
    const channelParam = request.nextUrl.searchParams.get("channel");
    const channel =
      channelParam && CHANNELS.includes(channelParam as PaymentChannel)
        ? (channelParam as PaymentChannel)
        : undefined;
    const startDate = request.nextUrl.searchParams.get("startDate") || undefined;
    const endDate = request.nextUrl.searchParams.get("endDate") || undefined;

    if (auth.session.user.actorCode === "ACT-01") {
      if (!auth.session.customerId) {
        return NextResponse.json({ ok: true, payments: [] });
      }
      const payments = await repos.payments.listPayments({
        customerId: auth.session.customerId,
        channel,
        startDate,
        endDate,
      });
      return NextResponse.json({ ok: true, payments });
    }

    const customerIdParam = request.nextUrl.searchParams.get("customerId");
    const payments = await repos.payments.listPayments({
      customerId: customerIdParam ? Number(customerIdParam) : undefined,
      channel,
      startDate,
      endDate,
    });
    return NextResponse.json({ ok: true, payments });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-01", "ACT-03", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as Record<string, unknown>;
    const mode =
      body.mode === "DIRECT_POS" ? "DIRECT_POS" : "INSTALLMENT_CHECKOUT";
    const paymentChannel = requireEnum(
      body.paymentChannel,
      CHANNELS,
      "Payment channel"
    );
    const repos = getRepositories();

    if (mode === "INSTALLMENT_CHECKOUT") {
      const contractId = requirePositiveInt(body.contractId, "Contract ID");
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

      let installment = body.installmentId
        ? await repos.preNeed.findInstallmentById(
            requirePositiveInt(body.installmentId, "Installment ID")
          )
        : null;

      if (!installment && body.installmentNo) {
        installment = await repos.preNeed.findInstallmentByNumber(
          contractId,
          requirePositiveInt(body.installmentNo, "Installment number")
        );
      }

      if (!installment || installment.contractId !== contractId) {
        throw new ValidationError(
          "Selected Pre-Need installment was not found on this contract."
        );
      }

      const idempotencyKey =
        optionalString(body.idempotencyKey, 90) ||
        `inst-${contractId}-${installment.installmentId}`;
      const externalRef =
        optionalString(body.externalRef, 90) ||
        `PM-SIM-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

      const payerName =
        optionalString(body.payerName, 140) || contract.customerName;
      const cashierName =
        auth.session.user.actorCode === "ACT-01"
          ? "Simulated Online Gateway (PayMongo Sandbox)"
          : auth.session.user.fullName;

      const { payment, receipt } =
        await repos.payments.recordInstallmentPaymentTransactional({
          idempotencyKey,
          contractId,
          installmentId: installment.installmentId,
          customerId: contract.customerId,
          payerName,
          paymentChannel,
          externalRef,
          hmacVerified: paymentChannel !== "CASH" && paymentChannel !== "CHECK",
          cashierName,
          recordedBy: auth.session.user.userId,
        });

      await repos.notifications.enqueueAndDispatchSimulated({
        customerId: contract.customerId,
        recipientAddress: contract.customerEmail,
        channel: "EMAIL",
        templateType: "DIGITAL_RECEIPT",
        subject: `Official Receipt ${receipt.receiptNumber} (${contract.contractNumber})`,
        messageBody: `Dear ${contract.customerName}, Official Receipt ${receipt.receiptNumber} for PHP ${receipt.amount.toLocaleString("en-PH", { minimumFractionDigits: 2 })} (${installment.label}) has been recorded. Remaining balance: PHP ${(receipt.balanceAfter ?? 0).toLocaleString("en-PH", { minimumFractionDigits: 2 })}.`,
        relatedEntityType: "OFFICIAL_RECEIPT",
        relatedEntityRef: receipt.receiptNumber,
      });

      await repos.auditLogs.appendAuditLog({
        userId: auth.session.user.userId,
        actorName: auth.session.user.fullName,
        actorCode: auth.session.user.actorCode,
        actionCode: "INSTALLMENT_PAYMENT_RECORDED",
        entityTable: "official_receipts",
        entityRef: receipt.receiptNumber,
        details: {
          contractNumber: contract.contractNumber,
          installmentNo: installment.installmentNo,
          amount: receipt.amount,
          channel: paymentChannel,
          balanceAfter: receipt.balanceAfter,
        },
        ipAddress: extractClientIp(request),
      });

      return NextResponse.json({ ok: true, payment, receipt }, { status: 201 });
    }

    // DIRECT_POS (ACT-03 / ACT-05 walk-in cashier POS)
    if (auth.session.user.actorCode === "ACT-01") {
      return NextResponse.json(
        {
          ok: false,
          code: "ERR_FORBIDDEN",
          error: "Direct walk-in POS is restricted to Finance & Cashier staff.",
        },
        { status: 403 }
      );
    }

    const customerId = requirePositiveInt(body.customerId, "Customer");
    const payerName = requireString(body.payerName, "Payer name", 150);
    const particulars = requireString(body.particulars, "Particulars", 220);
    const amount = requirePositiveNumber(body.amount, "Payment amount");
    const caseId = body.caseId ? Number(body.caseId) : null;
    const contractId = body.contractId ? Number(body.contractId) : null;
    const idempotencyKey =
      optionalString(body.idempotencyKey, 90) ||
      `pos-${customerId}-${crypto.randomUUID()}`;
    const externalRef = optionalString(body.externalRef, 90);

    const { payment, receipt } =
      await repos.payments.recordDirectPaymentTransactional({
        idempotencyKey,
        customerId,
        caseId,
        contractId,
        payerName,
        particulars,
        paymentChannel,
        amount,
        externalRef,
        hmacVerified: false,
        cashierName: auth.session.user.fullName,
        recordedBy: auth.session.user.userId,
      });

    const customer = await repos.customers.findById(customerId);
    if (customer) {
      await repos.notifications.enqueueAndDispatchSimulated({
        customerId,
        recipientAddress: customer.email,
        channel: "EMAIL",
        templateType: "DIGITAL_RECEIPT",
        subject: `Official Receipt ${receipt.receiptNumber}`,
        messageBody: `Dear ${customer.fullName}, walk-in payment of PHP ${amount.toLocaleString("en-PH", { minimumFractionDigits: 2 })} (${particulars}) has been posted under Official Receipt ${receipt.receiptNumber}.`,
        relatedEntityType: "OFFICIAL_RECEIPT",
        relatedEntityRef: receipt.receiptNumber,
      });
    }

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: "POS_PAYMENT_ISSUED",
      entityTable: "official_receipts",
      entityRef: receipt.receiptNumber,
      details: { payerName, amount, paymentChannel, particulars },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ ok: true, payment, receipt }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
