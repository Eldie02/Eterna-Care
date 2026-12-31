import type {
  PaymentRepository,
  PreNeedRepository,
} from "@/lib/db/interfaces/repositories";
import type {
  InstallmentStatus,
  OfficialReceiptRecord,
  PaymentChannel,
  PaymentRecord,
  PreNeedContractRecord,
  PreNeedInstallmentRecord,
} from "@/types/domain";
import {
  executeStatement,
  queryRows,
  toIsoStr,
  toNullableIsoStr,
  withPgTransaction,
  type PgRow,
} from "./pg-pool";

const ADVISORY_LOCK_OFFICIAL_RECEIPTS = 1003;

function mapContractRow(r: PgRow): PreNeedContractRecord {
  return {
    contractId: Number(r.contract_id),
    contractNumber: String(r.contract_number),
    customerId: Number(r.customer_id),
    customerName: String(r.customer_name),
    customerEmail: String(r.customer_email),
    packageId: Number(r.package_id),
    packageName: String(r.package_name),
    authorizedIssuer: String(r.authorized_issuer),
    planTitle: String(r.plan_title),
    termMonths: Number(r.term_months),
    contractPrice: Number(r.contract_price),
    downpaymentAmount: Number(r.downpayment_amount),
    totalPaid: Number(r.total_paid),
    remainingBalance: Number(r.remaining_balance),
    enrollmentDate: toIsoStr(r.enrollment_date),
    maturityDate: toIsoStr(r.maturity_date),
    remindersEnabled: Boolean(r.reminders_enabled),
    agreementDocumentId: r.agreement_document_id
      ? Number(r.agreement_document_id)
      : null,
    agreementFilename: r.agreement_filename
      ? String(r.agreement_filename)
      : null,
    status: r.status as "ACTIVE" | "COMPLETED" | "CANCELLED",
    paidInstallmentsCount:
      r.paid_installments_count !== undefined
        ? Number(r.paid_installments_count)
        : undefined,
    createdAt: toIsoStr(r.created_at),
  };
}

function mapInstallmentRow(r: PgRow): PreNeedInstallmentRecord {
  return {
    installmentId: Number(r.installment_id),
    contractId: Number(r.contract_id),
    contractNumber: r.contract_number ? String(r.contract_number) : undefined,
    installmentNo: Number(r.installment_no),
    label: String(r.label),
    dueDate: toIsoStr(r.due_date),
    amountDue: Number(r.amount_due),
    amountPaid: Number(r.amount_paid),
    status: r.status as InstallmentStatus,
    paidAt: toNullableIsoStr(r.paid_at),
    paymentChannel: r.payment_channel ? String(r.payment_channel) : null,
    receiptNumber: r.receipt_number ? String(r.receipt_number) : null,
    receiptId: r.receipt_id ? Number(r.receipt_id) : null,
  };
}

const CONTRACT_SELECT = `
  SELECT pc.*,
         cu.full_name AS customer_name,
         cu.email AS customer_email,
         pkg.package_name,
         doc.original_filename AS agreement_filename,
         (SELECT COUNT(*) FROM pre_need_installments pi WHERE pi.contract_id = pc.contract_id AND pi.status = 'PAID') AS paid_installments_count
  FROM pre_need_contracts pc
  INNER JOIN customers cu ON cu.customer_id = pc.customer_id
  INNER JOIN funeral_packages pkg ON pkg.package_id = pc.package_id
  LEFT JOIN documents doc ON doc.document_id = pc.agreement_document_id
`;

export class PostgresPreNeedRepository implements PreNeedRepository {
  async listContracts(customerId?: number): Promise<PreNeedContractRecord[]> {
    const params: unknown[] = [];
    const whereSql = customerId ? "WHERE pc.customer_id = $1" : "";
    if (customerId) params.push(customerId);
    const rows = await queryRows(
      `${CONTRACT_SELECT} ${whereSql} ORDER BY pc.contract_id DESC`,
      params
    );
    return rows.map(mapContractRow);
  }

  async findContractById(
    contractId: number
  ): Promise<PreNeedContractRecord | null> {
    const rows = await queryRows(
      `${CONTRACT_SELECT} WHERE pc.contract_id = $1 LIMIT 1`,
      [contractId]
    );
    return rows.length ? mapContractRow(rows[0]) : null;
  }

  async findContractByNumber(
    contractNumber: string
  ): Promise<PreNeedContractRecord | null> {
    const rows = await queryRows(
      `${CONTRACT_SELECT} WHERE UPPER(pc.contract_number) = UPPER($1) LIMIT 1`,
      [contractNumber.trim()]
    );
    return rows.length ? mapContractRow(rows[0]) : null;
  }

  async listInstallments(
    contractId: number
  ): Promise<PreNeedInstallmentRecord[]> {
    const rows = await queryRows(
      `SELECT pi.*, pc.contract_number,
              p.payment_channel,
              orr.receipt_number,
              orr.receipt_id
       FROM pre_need_installments pi
       INNER JOIN pre_need_contracts pc ON pc.contract_id = pi.contract_id
       LEFT JOIN payments p ON p.installment_id = pi.installment_id AND p.verification_status <> 'VOIDED'
       LEFT JOIN official_receipts orr ON orr.payment_id = p.payment_id
       WHERE pi.contract_id = $1
       ORDER BY pi.installment_no ASC`,
      [contractId]
    );
    return rows.map(mapInstallmentRow);
  }

  async findInstallmentById(
    installmentId: number
  ): Promise<PreNeedInstallmentRecord | null> {
    const rows = await queryRows(
      `SELECT pi.*, pc.contract_number,
              p.payment_channel,
              orr.receipt_number,
              orr.receipt_id
       FROM pre_need_installments pi
       INNER JOIN pre_need_contracts pc ON pc.contract_id = pi.contract_id
       LEFT JOIN payments p ON p.installment_id = pi.installment_id AND p.verification_status <> 'VOIDED'
       LEFT JOIN official_receipts orr ON orr.payment_id = p.payment_id
       WHERE pi.installment_id = $1
       LIMIT 1`,
      [installmentId]
    );
    return rows.length ? mapInstallmentRow(rows[0]) : null;
  }

  async findInstallmentByNumber(
    contractId: number,
    installmentNo: number
  ): Promise<PreNeedInstallmentRecord | null> {
    const rows = await queryRows(
      `SELECT pi.*, pc.contract_number,
              p.payment_channel,
              orr.receipt_number,
              orr.receipt_id
       FROM pre_need_installments pi
       INNER JOIN pre_need_contracts pc ON pc.contract_id = pi.contract_id
       LEFT JOIN payments p ON p.installment_id = pi.installment_id AND p.verification_status <> 'VOIDED'
       LEFT JOIN official_receipts orr ON orr.payment_id = p.payment_id
       WHERE pi.contract_id = $1 AND pi.installment_no = $2
       LIMIT 1`,
      [contractId, installmentNo]
    );
    return rows.length ? mapInstallmentRow(rows[0]) : null;
  }

  async listUpcomingRemindersDueWithinDays(daysAhead: number) {
    const rows = await queryRows(
      `SELECT pi.*,
              pc.contract_number, pc.customer_id, pc.package_id, pc.authorized_issuer,
              pc.plan_title, pc.term_months, pc.contract_price, pc.downpayment_amount,
              pc.total_paid, pc.remaining_balance, pc.enrollment_date, pc.maturity_date,
              pc.reminders_enabled, pc.agreement_document_id, pc.status AS contract_status,
              pc.created_at AS contract_created_at,
              cu.full_name AS customer_name, cu.email AS customer_email, cu.mobile_no AS customer_mobile,
              pkg.package_name
       FROM pre_need_installments pi
       INNER JOIN pre_need_contracts pc ON pc.contract_id = pi.contract_id
       INNER JOIN customers cu ON cu.customer_id = pc.customer_id
       INNER JOIN funeral_packages pkg ON pkg.package_id = pc.package_id
       WHERE pc.status = 'ACTIVE'
         AND pc.reminders_enabled = TRUE
         AND pi.status IN ('DUE_SOON', 'UPCOMING', 'OVERDUE')
         AND pi.due_date <= (CURRENT_DATE + $1::int)
       ORDER BY pi.due_date ASC`,
      [daysAhead]
    );

    return rows.map((r) => ({
      installment: mapInstallmentRow(r),
      contract: {
        contractId: Number(r.contract_id),
        contractNumber: String(r.contract_number),
        customerId: Number(r.customer_id),
        customerName: String(r.customer_name),
        customerEmail: String(r.customer_email),
        packageId: Number(r.package_id),
        packageName: String(r.package_name),
        authorizedIssuer: String(r.authorized_issuer),
        planTitle: String(r.plan_title),
        termMonths: Number(r.term_months),
        contractPrice: Number(r.contract_price),
        downpaymentAmount: Number(r.downpayment_amount),
        totalPaid: Number(r.total_paid),
        remainingBalance: Number(r.remaining_balance),
        enrollmentDate: toIsoStr(r.enrollment_date),
        maturityDate: toIsoStr(r.maturity_date),
        remindersEnabled: Boolean(r.reminders_enabled),
        agreementDocumentId: r.agreement_document_id
          ? Number(r.agreement_document_id)
          : null,
        agreementFilename: null,
        status: r.contract_status as "ACTIVE" | "COMPLETED" | "CANCELLED",
        createdAt: toIsoStr(r.contract_created_at),
      },
      customerMobile: String(r.customer_mobile),
      customerEmail: String(r.customer_email),
    }));
  }

  async enrollContractWithSchedule(input: {
    contractNumber: string;
    customerId: number;
    packageId: number;
    authorizedIssuer: string;
    planTitle: string;
    termMonths: number;
    contractPrice: number;
    downpaymentAmount: number;
    enrollmentDate: string;
    maturityDate: string;
    agreementDocumentId?: number | null;
    createdBy?: number | null;
    scheduleRows: Array<{
      installmentNo: number;
      label: string;
      dueDate: string;
      amountDue: number;
    }>;
  }): Promise<PreNeedContractRecord> {
    const newContractId = await withPgTransaction(async (client) => {
      const dupCheck = await queryRows(
        `SELECT contract_id FROM pre_need_contracts WHERE UPPER(contract_number) = UPPER($1) FOR UPDATE`,
        [input.contractNumber.trim()],
        client
      );
      if (dupCheck.length > 0) {
        const err = new Error(
          `ERR_DUP_CONTRACT_REF: Contract reference ${input.contractNumber} is already registered.`
        ) as Error & { code?: string };
        err.code = "ERR_DUP_CONTRACT_REF";
        throw err;
      }

      let insertedContractId: number;
      try {
        const ins = await executeStatement(
          `INSERT INTO pre_need_contracts
           (contract_number, customer_id, package_id, authorized_issuer, plan_title, term_months, contract_price, downpayment_amount, total_paid, remaining_balance, enrollment_date, maturity_date, reminders_enabled, agreement_document_id, status, created_by)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 0.00, $9, $10, $11, TRUE, $12, 'ACTIVE', $13)
           RETURNING contract_id`,
          [
            input.contractNumber.trim().toUpperCase(),
            input.customerId,
            input.packageId,
            input.authorizedIssuer.trim(),
            input.planTitle.trim(),
            input.termMonths,
            input.contractPrice,
            input.downpaymentAmount,
            input.contractPrice,
            input.enrollmentDate,
            input.maturityDate,
            input.agreementDocumentId ?? null,
            input.createdBy ?? null,
          ],
          client
        );
        insertedContractId = Number(ins.rows[0].contract_id);
      } catch (dbErr) {
        const pgErr = dbErr as { code?: string };
        if (pgErr?.code === "23505") {
          const err = new Error(
            `ERR_DUP_CONTRACT_REF: Contract reference ${input.contractNumber} is already registered.`
          ) as Error & { code?: string };
          err.code = "ERR_DUP_CONTRACT_REF";
          throw err;
        }
        throw dbErr;
      }

      for (const row of input.scheduleRows) {
        const status: InstallmentStatus =
          row.installmentNo === 1 ? "DUE_SOON" : "UPCOMING";
        await executeStatement(
          `INSERT INTO pre_need_installments
           (contract_id, installment_no, label, due_date, amount_due, amount_paid, status)
           VALUES ($1, $2, $3, $4, $5, 0.00, $6)`,
          [
            insertedContractId,
            row.installmentNo,
            row.label,
            row.dueDate,
            row.amountDue,
            status,
          ],
          client
        );
      }

      if (input.agreementDocumentId) {
        await executeStatement(
          `UPDATE documents SET owner_id = $1 WHERE document_id = $2`,
          [insertedContractId, input.agreementDocumentId],
          client
        );
      }

      return insertedContractId;
    });

    const created = await this.findContractById(newContractId);
    if (!created) throw new Error("Failed to load enrolled Pre-Need contract");
    return created;
  }

  async setRemindersEnabled(
    contractId: number,
    enabled: boolean
  ): Promise<void> {
    await executeStatement(
      `UPDATE pre_need_contracts SET reminders_enabled = $1 WHERE contract_id = $2`,
      [enabled, contractId]
    );
  }

  async attachAgreementDocument(
    contractId: number,
    documentId: number
  ): Promise<void> {
    await executeStatement(
      `UPDATE pre_need_contracts SET agreement_document_id = $1 WHERE contract_id = $2`,
      [documentId, contractId]
    );
    await executeStatement(
      `UPDATE documents SET owner_type = 'PRE_NEED_CONTRACT', owner_id = $1 WHERE document_id = $2`,
      [contractId, documentId]
    );
  }
}

function mapPaymentRow(r: PgRow): PaymentRecord {
  return {
    paymentId: Number(r.payment_id),
    idempotencyKey: String(r.idempotency_key),
    customerId: Number(r.customer_id),
    customerName: r.customer_name ? String(r.customer_name) : undefined,
    caseId: r.case_id ? Number(r.case_id) : null,
    caseNumber: r.case_number ? String(r.case_number) : null,
    contractId: r.contract_id ? Number(r.contract_id) : null,
    contractNumber: r.contract_number ? String(r.contract_number) : null,
    installmentId: r.installment_id ? Number(r.installment_id) : null,
    installmentNo: r.installment_no ? Number(r.installment_no) : null,
    payerName: String(r.payer_name),
    particulars: String(r.particulars),
    paymentChannel: r.payment_channel as PaymentChannel,
    amount: Number(r.amount),
    externalRef: r.external_ref ? String(r.external_ref) : null,
    hmacVerified: Boolean(r.hmac_verified),
    xeroSyncStatus: r.xero_sync_status as "PENDING" | "SYNCED",
    xeroJournalId: r.xero_journal_id ? String(r.xero_journal_id) : null,
    verificationStatus: r.verification_status as
      | "VERIFIED"
      | "PENDING_REVIEW"
      | "VOIDED",
    receiptNumber: r.receipt_number ? String(r.receipt_number) : null,
    receiptId: r.receipt_id ? Number(r.receipt_id) : null,
    balanceAfter:
      r.balance_after !== null && r.balance_after !== undefined
        ? Number(r.balance_after)
        : null,
    paidAt: toIsoStr(r.paid_at),
  };
}

function mapReceiptRow(r: PgRow): OfficialReceiptRecord {
  return {
    receiptId: Number(r.receipt_id),
    receiptNumber: String(r.receipt_number),
    paymentId: Number(r.payment_id),
    customerId: Number(r.customer_id),
    issuedTo: String(r.issued_to),
    particulars: String(r.particulars),
    referenceCode: String(r.reference_code),
    amount: Number(r.amount),
    paymentChannel: r.payment_channel as PaymentChannel,
    externalRef: r.external_ref ? String(r.external_ref) : null,
    balanceAfter:
      r.balance_after !== null && r.balance_after !== undefined
        ? Number(r.balance_after)
        : null,
    cashierName: String(r.cashier_name),
    issuedAt: toIsoStr(r.issued_at),
  };
}

export class PostgresPaymentRepository implements PaymentRepository {
  async listPayments(filters?: {
    customerId?: number;
    channel?: PaymentChannel;
    startDate?: string;
    endDate?: string;
  }): Promise<PaymentRecord[]> {
    const clauses: string[] = [];
    const params: unknown[] = [];

    if (filters?.customerId) {
      params.push(filters.customerId);
      clauses.push(`p.customer_id = $${params.length}`);
    }
    if (filters?.channel) {
      params.push(filters.channel);
      clauses.push(`p.payment_channel = $${params.length}`);
    }
    if (filters?.startDate) {
      params.push(filters.startDate);
      clauses.push(`p.paid_at::date >= $${params.length}::date`);
    }
    if (filters?.endDate) {
      params.push(filters.endDate);
      clauses.push(`p.paid_at::date <= $${params.length}::date`);
    }

    const whereSql = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const rows = await queryRows(
      `SELECT p.*,
              cu.full_name AS customer_name,
              fc.case_number,
              pc.contract_number,
              pi.installment_no,
              orr.receipt_number,
              orr.receipt_id,
              orr.balance_after
       FROM payments p
       INNER JOIN customers cu ON cu.customer_id = p.customer_id
       LEFT JOIN funeral_cases fc ON fc.case_id = p.case_id
       LEFT JOIN pre_need_contracts pc ON pc.contract_id = p.contract_id
       LEFT JOIN pre_need_installments pi ON pi.installment_id = p.installment_id
       LEFT JOIN official_receipts orr ON orr.payment_id = p.payment_id
       ${whereSql}
       ORDER BY p.payment_id DESC`,
      params
    );
    return rows.map(mapPaymentRow);
  }

  async findReceiptById(
    receiptId: number
  ): Promise<OfficialReceiptRecord | null> {
    const rows = await queryRows(
      `SELECT * FROM official_receipts WHERE receipt_id = $1 LIMIT 1`,
      [receiptId]
    );
    return rows.length ? mapReceiptRow(rows[0]) : null;
  }

  async findReceiptByNumber(
    receiptNumber: string
  ): Promise<OfficialReceiptRecord | null> {
    const rows = await queryRows(
      `SELECT * FROM official_receipts WHERE UPPER(receipt_number) = UPPER($1) LIMIT 1`,
      [receiptNumber.trim()]
    );
    return rows.length ? mapReceiptRow(rows[0]) : null;
  }

  async recordInstallmentPaymentTransactional(input: {
    idempotencyKey: string;
    contractId: number;
    installmentId: number;
    customerId: number;
    payerName: string;
    paymentChannel: PaymentChannel;
    externalRef?: string | null;
    hmacVerified: boolean;
    cashierName: string;
    recordedBy?: number | null;
  }): Promise<{ payment: PaymentRecord; receipt: OfficialReceiptRecord }> {
    const { paymentId, receiptId } = await withPgTransaction(async (client) => {
      const instRows = await queryRows(
        `SELECT pi.*, pc.contract_number, pc.total_paid, pc.remaining_balance, pc.contract_price
         FROM pre_need_installments pi
         INNER JOIN pre_need_contracts pc ON pc.contract_id = pi.contract_id
         WHERE pi.installment_id = $1 AND pi.contract_id = $2
         FOR UPDATE OF pi, pc`,
        [input.installmentId, input.contractId],
        client
      );
      if (!instRows.length) {
        throw new Error("Selected Pre-Need installment not found");
      }
      const inst = instRows[0];
      if (inst.status === "PAID") {
        const dupErr = new Error(
          `ERR_DUPLICATE_PAYMENT: Installment #${inst.installment_no} is already paid.`
        ) as Error & { code?: string };
        dupErr.code = "ERR_DUPLICATE_PAYMENT";
        throw dupErr;
      }

      const amount = Number(inst.amount_due);
      const contractNumber = String(inst.contract_number);
      const newTotalPaid = Number((Number(inst.total_paid) + amount).toFixed(2));
      const newRemaining = Math.max(
        0,
        Number((Number(inst.contract_price) - newTotalPaid).toFixed(2))
      );

      await executeStatement(
        `SELECT pg_advisory_xact_lock($1)`,
        [ADVISORY_LOCK_OFFICIAL_RECEIPTS],
        client
      );
      const orSeqRows = await queryRows(
        `SELECT receipt_number FROM official_receipts ORDER BY receipt_id DESC LIMIT 1`,
        [],
        client
      );
      let nextSeq = 10483;
      if (orSeqRows.length) {
        const last = String(orSeqRows[0].receipt_number);
        const m = last.match(/(\d+)$/);
        if (m) nextSeq = Math.max(10483, Number(m[1]) + 1);
      }
      const receiptNumber = `EC-OR-2026-${nextSeq}`;
      const particulars = `Pre-Need Installment ${inst.label} (${contractNumber})`;

      let insertedPaymentId: number;
      try {
        const payIns = await executeStatement(
          `INSERT INTO payments
           (idempotency_key, customer_id, contract_id, installment_id, payer_name, particulars, payment_channel, amount, external_ref, hmac_verified, xero_sync_status, verification_status, recorded_by, paid_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'PENDING', 'VERIFIED', $11, NOW())
           RETURNING payment_id`,
          [
            input.idempotencyKey,
            input.customerId,
            input.contractId,
            input.installmentId,
            input.payerName.trim(),
            particulars,
            input.paymentChannel,
            amount,
            input.externalRef || null,
            input.hmacVerified,
            input.recordedBy ?? null,
          ],
          client
        );
        insertedPaymentId = Number(payIns.rows[0].payment_id);
      } catch (dbErr) {
        const pgErr = dbErr as { code?: string };
        if (pgErr?.code === "23505") {
          const dupErr = new Error(
            `ERR_DUPLICATE_PAYMENT: Installment #${inst.installment_no} is already paid.`
          ) as Error & { code?: string };
          dupErr.code = "ERR_DUPLICATE_PAYMENT";
          throw dupErr;
        }
        throw dbErr;
      }

      const orIns = await executeStatement(
        `INSERT INTO official_receipts
         (receipt_number, payment_id, customer_id, issued_to, particulars, reference_code, amount, payment_channel, external_ref, balance_after, cashier_name, issued_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
         RETURNING receipt_id`,
        [
          receiptNumber,
          insertedPaymentId,
          input.customerId,
          input.payerName.trim(),
          particulars,
          contractNumber,
          amount,
          input.paymentChannel,
          input.externalRef || null,
          newRemaining,
          input.cashierName,
        ],
        client
      );
      const insertedReceiptId = Number(orIns.rows[0].receipt_id);

      await executeStatement(
        `UPDATE pre_need_installments
         SET amount_paid = $1, status = 'PAID', paid_at = NOW()
         WHERE installment_id = $2`,
        [amount, input.installmentId],
        client
      );

      await executeStatement(
        `UPDATE pre_need_installments
         SET status = 'DUE_SOON', updated_at = NOW()
         WHERE installment_id = (
           SELECT installment_id
           FROM pre_need_installments
           WHERE contract_id = $1 AND status = 'UPCOMING'
           ORDER BY installment_no ASC
           LIMIT 1
         )`,
        [input.contractId],
        client
      );

      await executeStatement(
        `UPDATE pre_need_contracts
         SET total_paid = $1,
             remaining_balance = $2,
             status = CASE WHEN $3 <= 0 THEN 'COMPLETED' ELSE status END
         WHERE contract_id = $4`,
        [newTotalPaid, newRemaining, newRemaining, input.contractId],
        client
      );

      return { paymentId: insertedPaymentId, receiptId: insertedReceiptId };
    });

    const payments = await this.listPayments();
    const payment = payments.find((p) => p.paymentId === paymentId);
    const receipt = await this.findReceiptById(receiptId);
    if (!payment || !receipt) {
      throw new Error("Failed to reload recorded installment payment");
    }
    return { payment, receipt };
  }

  async recordDirectPaymentTransactional(input: {
    idempotencyKey: string;
    customerId: number;
    caseId?: number | null;
    contractId?: number | null;
    payerName: string;
    particulars: string;
    paymentChannel: PaymentChannel;
    amount: number;
    externalRef?: string | null;
    hmacVerified: boolean;
    cashierName: string;
    recordedBy?: number | null;
  }): Promise<{ payment: PaymentRecord; receipt: OfficialReceiptRecord }> {
    const { paymentId, receiptId } = await withPgTransaction(async (client) => {
      let referenceCode = "WALKIN-POS";
      let balanceAfter: number | null = null;

      if (input.caseId) {
        const caseRows = await queryRows(
          `SELECT fc.case_number, fc.total_contract_amount,
                  COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.case_id = fc.case_id AND p.verification_status <> 'VOIDED'), 0) AS paid_so_far
           FROM funeral_cases fc
           WHERE fc.case_id = $1
           FOR UPDATE OF fc`,
          [input.caseId],
          client
        );
        if (caseRows.length) {
          referenceCode = String(caseRows[0].case_number);
          const totalAmt = Number(caseRows[0].total_contract_amount);
          const paidSoFar = Number(caseRows[0].paid_so_far);
          balanceAfter = Math.max(
            0,
            Number((totalAmt - (paidSoFar + input.amount)).toFixed(2))
          );
        }
      } else if (input.contractId) {
        const pcRows = await queryRows(
          `SELECT contract_number, remaining_balance FROM pre_need_contracts WHERE contract_id = $1 FOR UPDATE`,
          [input.contractId],
          client
        );
        if (pcRows.length) {
          referenceCode = String(pcRows[0].contract_number);
          balanceAfter = Math.max(
            0,
            Number(
              (Number(pcRows[0].remaining_balance) - input.amount).toFixed(2)
            )
          );
        }
      }

      await executeStatement(
        `SELECT pg_advisory_xact_lock($1)`,
        [ADVISORY_LOCK_OFFICIAL_RECEIPTS],
        client
      );
      const orSeqRows = await queryRows(
        `SELECT receipt_number FROM official_receipts ORDER BY receipt_id DESC LIMIT 1`,
        [],
        client
      );
      let nextSeq = 10483;
      if (orSeqRows.length) {
        const last = String(orSeqRows[0].receipt_number);
        const m = last.match(/(\d+)$/);
        if (m) nextSeq = Math.max(10483, Number(m[1]) + 1);
      }
      const receiptNumber = `EC-OR-2026-${nextSeq}`;

      const verificationStatus =
        input.paymentChannel === "CHECK" ? "PENDING_REVIEW" : "VERIFIED";

      const payIns = await executeStatement(
        `INSERT INTO payments
         (idempotency_key, customer_id, case_id, contract_id, payer_name, particulars, payment_channel, amount, external_ref, hmac_verified, xero_sync_status, verification_status, recorded_by, paid_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'PENDING', $11, $12, NOW())
         RETURNING payment_id`,
        [
          input.idempotencyKey,
          input.customerId,
          input.caseId ?? null,
          input.contractId ?? null,
          input.payerName.trim(),
          input.particulars.trim(),
          input.paymentChannel,
          input.amount,
          input.externalRef || null,
          input.hmacVerified,
          verificationStatus,
          input.recordedBy ?? null,
        ],
        client
      );
      const insertedPaymentId = Number(payIns.rows[0].payment_id);

      const orIns = await executeStatement(
        `INSERT INTO official_receipts
         (receipt_number, payment_id, customer_id, issued_to, particulars, reference_code, amount, payment_channel, external_ref, balance_after, cashier_name, issued_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
         RETURNING receipt_id`,
        [
          receiptNumber,
          insertedPaymentId,
          input.customerId,
          input.payerName.trim(),
          input.particulars.trim(),
          referenceCode,
          input.amount,
          input.paymentChannel,
          input.externalRef || null,
          balanceAfter,
          input.cashierName,
        ],
        client
      );

      return {
        paymentId: insertedPaymentId,
        receiptId: Number(orIns.rows[0].receipt_id),
      };
    });

    const payments = await this.listPayments();
    const payment = payments.find((p) => p.paymentId === paymentId);
    const receipt = await this.findReceiptById(receiptId);
    if (!payment || !receipt) {
      throw new Error("Failed to reload recorded direct payment");
    }
    return { payment, receipt };
  }

  async syncPendingPaymentsToXero(): Promise<{ syncedCount: number }> {
    return withPgTransaction(async (client) => {
      const pending = await queryRows(
        `SELECT payment_id FROM payments
         WHERE xero_sync_status = 'PENDING' AND verification_status = 'VERIFIED'
         ORDER BY payment_id ASC
         FOR UPDATE`,
        [],
        client
      );
      const seq = 9413 + Math.floor(pending.length);
      for (const row of pending) {
        const pid = Number(row.payment_id);
        const journalId = `XRO-JRN-${seq + pid}`;
        await executeStatement(
          `UPDATE payments SET xero_sync_status = 'SYNCED', xero_journal_id = $1 WHERE payment_id = $2`,
          [journalId, pid],
          client
        );
      }
      return { syncedCount: pending.length };
    });
  }

  async verifyPaymentStatus(
    paymentId: number,
    status: "VERIFIED" | "VOIDED"
  ): Promise<PaymentRecord | null> {
    await executeStatement(
      `UPDATE payments SET verification_status = $1 WHERE payment_id = $2`,
      [status, paymentId]
    );
    const list = await this.listPayments();
    return list.find((p) => p.paymentId === paymentId) ?? null;
  }
}
