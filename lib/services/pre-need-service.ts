import { ValidationError } from "@/lib/validations/validators";

export interface GeneratedScheduleRow {
  installmentNo: number;
  label: string;
  dueDate: string;
  amountDue: number;
}

function addMonthsIso(startDateIso: string, monthsToAdd: number): string {
  const [y, m, d] = startDateIso.split("-").map(Number);
  const targetMonthIndex = m - 1 + monthsToAdd;
  const targetYear = y + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const maxDayInTarget = new Date(
    Date.UTC(targetYear, normalizedMonth + 1, 0)
  ).getUTCDate();
  const clampedDay = Math.min(d, maxDayInTarget);
  const dt = new Date(Date.UTC(targetYear, normalizedMonth, clampedDay));
  return dt.toISOString().slice(0, 10);
}

/**
 * UC-04: Generates a centavo-exact N-month (default 36-month) Pre-Need schedule
 * guaranteed to sum strictly to `contractPrice`.
 */
export function buildPreNeedSchedule(input: {
  contractPrice: number;
  downpaymentAmount: number;
  termMonths?: number;
  enrollmentDate: string;
}): {
  maturityDate: string;
  rows: GeneratedScheduleRow[];
  totalScheduled: number;
} {
  const termMonths = input.termMonths ?? 36;
  if (!Number.isInteger(termMonths) || termMonths < 2 || termMonths > 120) {
    throw new ValidationError("Pre-Need termMonths must be between 2 and 120.");
  }

  const totalCents = Math.round(input.contractPrice * 100);
  const downCents = Math.round(input.downpaymentAmount * 100);

  if (totalCents <= 0) {
    throw new ValidationError("Contract price must be greater than zero.");
  }
  if (downCents < 0 || downCents >= totalCents) {
    throw new ValidationError(
      "Downpayment must be non-negative and less than the total contract price."
    );
  }

  const rows: GeneratedScheduleRow[] = [];

  if (downCents > 0) {
    // Installment #1 is Downpayment, remaining (termMonths - 1) installments amortize the balance
    const remainingCount = termMonths - 1;
    const remainingPoolCents = totalCents - downCents;
    const baseMonthlyCents = Math.floor(remainingPoolCents / remainingCount);
    const remainderCents =
      remainingPoolCents - baseMonthlyCents * remainingCount;

    rows.push({
      installmentNo: 1,
      label: `Installment #1 (Downpayment)`,
      dueDate: input.enrollmentDate,
      amountDue: Number((downCents / 100).toFixed(2)),
    });

    for (let i = 2; i <= termMonths; i += 1) {
      const isLast = i === termMonths;
      const cents = isLast
        ? baseMonthlyCents + remainderCents
        : baseMonthlyCents;
      rows.push({
        installmentNo: i,
        label: `Installment #${i} of ${termMonths}`,
        dueDate: addMonthsIso(input.enrollmentDate, i - 1),
        amountDue: Number((cents / 100).toFixed(2)),
      });
    }
  } else {
    const baseMonthlyCents = Math.floor(totalCents / termMonths);
    const remainderCents = totalCents - baseMonthlyCents * termMonths;

    for (let i = 1; i <= termMonths; i += 1) {
      const isLast = i === termMonths;
      const cents = isLast
        ? baseMonthlyCents + remainderCents
        : baseMonthlyCents;
      rows.push({
        installmentNo: i,
        label: `Installment #${i} of ${termMonths}`,
        dueDate: addMonthsIso(input.enrollmentDate, i - 1),
        amountDue: Number((cents / 100).toFixed(2)),
      });
    }
  }

  const totalScheduledCents = rows.reduce(
    (sum, r) => sum + Math.round(r.amountDue * 100),
    0
  );
  if (totalScheduledCents !== totalCents) {
    throw new Error(
      `Schedule integrity violation: scheduled ${totalScheduledCents} cents vs contract ${totalCents} cents.`
    );
  }

  const maturityDate = addMonthsIso(input.enrollmentDate, termMonths - 1);
  return {
    maturityDate,
    rows,
    totalScheduled: Number((totalScheduledCents / 100).toFixed(2)),
  };
}

export function normalizeContractReference(raw?: string | null): string {
  if (!raw || !raw.trim()) {
    const year = new Date().getFullYear();
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `IC-PN-${year}-${rand}`;
  }
  const normalized = raw.trim().toUpperCase();
  if (!/^IC-PN-\d{4}-[A-Z0-9]{3,12}$/.test(normalized)) {
    throw new ValidationError(
      "Contract reference must follow the IC-PN-YYYY-XXXX format (e.g., IC-PN-2026-8822)."
    );
  }
  return normalized;
}
