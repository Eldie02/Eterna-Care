import { getRepositories } from "@/lib/db/database-provider";

function escapeCsvCell(val: unknown): string {
  if (val === null || val === undefined) return "";
  const str = String(val);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvDocument(
  headers: string[],
  rows: Array<Array<unknown>>
): string {
  const headerLine = headers.map(escapeCsvCell).join(",");
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(","));
  return [headerLine, ...bodyLines].join("\r\n");
}

export type SupportedReportType =
  | "sales"
  | "aging"
  | "chapels"
  | "inventory"
  | "audit";

export async function generateSystemReport(input: {
  type: SupportedReportType;
  startDate?: string;
  endDate?: string;
  search?: string;
}) {
  const repos = getRepositories();

  if (input.type === "sales") {
    const payments = await repos.payments.listPayments({
      startDate: input.startDate,
      endDate: input.endDate,
    });
    const verified = payments.filter((p) => p.verificationStatus === "VERIFIED");
    const filtered = input.search?.trim()
      ? verified.filter(
          (p) =>
            p.payerName.toLowerCase().includes(input.search!.toLowerCase()) ||
            (p.receiptNumber || "")
              .toLowerCase()
              .includes(input.search!.toLowerCase()) ||
            p.particulars.toLowerCase().includes(input.search!.toLowerCase())
        )
      : verified;

    const totalRevenue = Number(
      filtered.reduce((acc, p) => acc + p.amount, 0).toFixed(2)
    );
    const byChannel: Record<string, number> = {};
    for (const p of filtered) {
      byChannel[p.paymentChannel] = Number(
        ((byChannel[p.paymentChannel] || 0) + p.amount).toFixed(2)
      );
    }

    const csv = buildCsvDocument(
      [
        "Receipt Number",
        "Date Paid",
        "Customer / Payer",
        "Particulars",
        "Channel",
        "Amount (PHP)",
        "Xero Sync",
        "Verification",
      ],
      filtered.map((p) => [
        p.receiptNumber || `PAY-${p.paymentId}`,
        p.paidAt,
        p.payerName,
        p.particulars,
        p.paymentChannel,
        p.amount.toFixed(2),
        p.xeroSyncStatus,
        p.verificationStatus,
      ])
    );

    return {
      title: "MCC Funeral Corporation — Verified Sales & Collections Report",
      summary: {
        totalRevenue,
        transactionCount: filtered.length,
        byChannel,
      },
      rows: filtered,
      csv,
    };
  }

  if (input.type === "aging") {
    const [contracts, cases, payments] = await Promise.all([
      repos.preNeed.listContracts(),
      repos.funeralCases.listCases(),
      repos.payments.listPayments(),
    ]);

    const todayMs = Date.now();
    const agingRows: Array<{
      accountType: "PRE_NEED_CONTRACT" | "FUNERAL_CASE";
      referenceNumber: string;
      customerName: string;
      planOrPackage: string;
      totalAmount: number;
      amountPaid: number;
      outstandingBalance: number;
      agingBucket: "Current" | "1-30 Days" | "31-60 Days" | "61-90+ Days";
      daysPastReference: number;
    }> = [];

    for (const c of contracts) {
      if (c.remainingBalance <= 0) continue;
      const installments = await repos.preNeed.listInstallments(c.contractId);
      const earliestUnpaid = installments.find((i) => i.status !== "PAID");
      let daysOverdue = 0;
      if (earliestUnpaid) {
        const dueMs = new Date(`${earliestUnpaid.dueDate}T00:00:00Z`).getTime();
        daysOverdue = Math.max(0, Math.floor((todayMs - dueMs) / 86400000));
      }
      const bucket =
        daysOverdue <= 0
          ? "Current"
          : daysOverdue <= 30
            ? "1-30 Days"
            : daysOverdue <= 60
              ? "31-60 Days"
              : "61-90+ Days";

      agingRows.push({
        accountType: "PRE_NEED_CONTRACT",
        referenceNumber: c.contractNumber,
        customerName: c.customerName,
        planOrPackage: c.planTitle,
        totalAmount: c.contractPrice,
        amountPaid: c.totalPaid,
        outstandingBalance: c.remainingBalance,
        agingBucket: bucket,
        daysPastReference: daysOverdue,
      });
    }

    for (const fc of cases) {
      const casePaid = payments
        .filter(
          (p) => p.caseId === fc.caseId && p.verificationStatus !== "VOIDED"
        )
        .reduce((s, p) => s + p.amount, 0);
      const balance = Number(
        Math.max(0, fc.totalContractAmount - casePaid).toFixed(2)
      );
      if (balance <= 0) continue;
      const createdMs = new Date(fc.createdAt.replace(" ", "T")).getTime();
      const ageDays = Math.max(
        0,
        Math.floor((todayMs - (Number.isFinite(createdMs) ? createdMs : todayMs)) / 86400000)
      );
      const bucket =
        ageDays <= 7
          ? "Current"
          : ageDays <= 30
            ? "1-30 Days"
            : ageDays <= 60
              ? "31-60 Days"
              : "61-90+ Days";

      agingRows.push({
        accountType: "FUNERAL_CASE",
        referenceNumber: fc.caseNumber,
        customerName: fc.customerName,
        planOrPackage: `${fc.packageName} (${fc.deceasedFullName})`,
        totalAmount: fc.totalContractAmount,
        amountPaid: Number(casePaid.toFixed(2)),
        outstandingBalance: balance,
        agingBucket: bucket,
        daysPastReference: ageDays,
      });
    }

    const filtered = input.search?.trim()
      ? agingRows.filter(
          (r) =>
            r.customerName.toLowerCase().includes(input.search!.toLowerCase()) ||
            r.referenceNumber.toLowerCase().includes(input.search!.toLowerCase())
        )
      : agingRows;

    const totalReceivables = Number(
      filtered.reduce((s, r) => s + r.outstandingBalance, 0).toFixed(2)
    );

    const csv = buildCsvDocument(
      [
        "Account Type",
        "Reference",
        "Customer Name",
        "Plan / Case",
        "Contract Amount (PHP)",
        "Paid (PHP)",
        "Outstanding Balance (PHP)",
        "Aging Bucket",
        "Days Aged",
      ],
      filtered.map((r) => [
        r.accountType,
        r.referenceNumber,
        r.customerName,
        r.planOrPackage,
        r.totalAmount.toFixed(2),
        r.amountPaid.toFixed(2),
        r.outstandingBalance.toFixed(2),
        r.agingBucket,
        r.daysPastReference,
      ])
    );

    return {
      title: "MCC Funeral Corporation — Accounts Receivable Aging Report",
      summary: {
        totalReceivables,
        accountCount: filtered.length,
      },
      rows: filtered,
      csv,
    };
  }

  if (input.type === "chapels") {
    const [chapels, cases] = await Promise.all([
      repos.chapels.listChapels(),
      repos.funeralCases.listCases(),
    ]);

    const rows = chapels.map((ch) => {
      const assignedCases = cases.filter((c) => c.chapelId === ch.chapelId);
      let bookedHours = 0;
      for (const fc of assignedCases) {
        if (fc.viewingStart && fc.viewingEnd) {
          const s = new Date(fc.viewingStart.replace(" ", "T")).getTime();
          const e = new Date(fc.viewingEnd.replace(" ", "T")).getTime();
          if (Number.isFinite(s) && Number.isFinite(e) && e > s) {
            bookedHours += Math.round((e - s) / 3600000);
          }
        }
      }
      const bookedDays = Number((bookedHours / 24).toFixed(1));
      const estimatedFacilityValue = Number(
        (Math.max(bookedDays, assignedCases.length) * ch.dailyRate).toFixed(2)
      );
      return {
        chapelCode: ch.chapelCode,
        chapelName: ch.chapelName,
        capacity: ch.capacity,
        dailyRate: ch.dailyRate,
        status: ch.status,
        activeCaseNumber: ch.activeCaseNumber || "—",
        totalAssignedCases: assignedCases.length,
        bookedHours,
        bookedDays,
        estimatedFacilityValue,
      };
    });

    const csv = buildCsvDocument(
      [
        "Chapel Code",
        "Chapel Name",
        "Capacity",
        "Daily Rate (PHP)",
        "Current Status",
        "Active Case",
        "Assigned Cases",
        "Booked Hours",
        "Est. Facility Value (PHP)",
      ],
      rows.map((r) => [
        r.chapelCode,
        r.chapelName,
        r.capacity,
        r.dailyRate.toFixed(2),
        r.status,
        r.activeCaseNumber,
        r.totalAssignedCases,
        r.bookedHours,
        r.estimatedFacilityValue.toFixed(2),
      ])
    );

    return {
      title: "MCC Funeral Corporation — Menzi 4-Chapel Utilization Report",
      summary: {
        totalChapels: rows.length,
        occupiedOrReserved: rows.filter(
          (r) => r.status === "OCCUPIED" || r.status === "RESERVED"
        ).length,
      },
      rows,
      csv,
    };
  }

  if (input.type === "inventory") {
    const products = await repos.products.listProducts({
      search: input.search,
    });
    const rows = products.map((p) => ({
      sku: p.sku,
      productName: p.productName,
      category: p.category,
      warehouseBin: p.warehouseBin,
      qtyOnHand: p.qtyOnHand,
      qtyReserved: p.qtyReserved,
      qtyAvailable: p.qtyAvailable,
      reorderThreshold: p.reorderThreshold,
      unitPrice: p.unitPrice,
      stockValuation: Number((p.qtyOnHand * p.unitPrice).toFixed(2)),
      reorderStatus:
        p.qtyAvailable <= 0
          ? "OUT_OF_STOCK"
          : p.qtyAvailable <= p.reorderThreshold
            ? "LOW_STOCK"
            : "HEALTHY",
    }));

    const totalValuation = Number(
      rows.reduce((s, r) => s + r.stockValuation, 0).toFixed(2)
    );
    const lowStockCount = rows.filter(
      (r) => r.reorderStatus !== "HEALTHY"
    ).length;

    const csv = buildCsvDocument(
      [
        "SKU",
        "Product Name",
        "Category",
        "Bin",
        "On Hand",
        "Reserved",
        "Available",
        "Reorder Threshold",
        "Unit Price (PHP)",
        "Valuation (PHP)",
        "Status",
      ],
      rows.map((r) => [
        r.sku,
        r.productName,
        r.category,
        r.warehouseBin,
        r.qtyOnHand,
        r.qtyReserved,
        r.qtyAvailable,
        r.reorderThreshold,
        r.unitPrice.toFixed(2),
        r.stockValuation.toFixed(2),
        r.reorderStatus,
      ])
    );

    return {
      title: "MCC Funeral Corporation — Memorial Inventory Valuation & Stock Report",
      summary: {
        skuCount: rows.length,
        totalValuation,
        lowStockCount,
      },
      rows,
      csv,
    };
  }

  // audit
  const logs = await repos.auditLogs.listAuditLogs({
    startDate: input.startDate,
    endDate: input.endDate,
    search: input.search,
    limit: 300,
  });

  const csv = buildCsvDocument(
    [
      "Log ID",
      "Timestamp",
      "Actor Code",
      "Actor Name",
      "Action Code",
      "Entity Table",
      "Entity Ref",
      "IP Address",
      "Details",
    ],
    logs.map((l) => [
      l.logId,
      l.createdAt,
      l.actorCode,
      l.actorName,
      l.actionCode,
      l.entityTable,
      l.entityRef,
      l.ipAddress,
      l.detailsJson || "",
    ])
  );

  return {
    title: "MCC Funeral Corporation — R.A. 10173 Security & Audit Trail Report",
    summary: {
      totalEvents: logs.length,
    },
    rows: logs,
    csv,
  };
}
