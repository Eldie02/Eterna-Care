"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { PrintableReceiptModal } from "@/components/shared/PrintableReceiptModal";
import { emitDatabaseSync, useDatabaseSync } from "@/lib/utils/client-sync";
import type {
  CustomerRecord,
  FuneralCaseRecord,
  OfficialReceiptRecord,
  PaymentChannel,
  PaymentRecord,
  PreNeedContractRecord,
} from "@/types/domain";

type FinanceTab = "pos" | "ledger" | "reports";

interface AgingRow {
  accountType: string;
  referenceNumber: string;
  customerName: string;
  planOrPackage: string;
  totalAmount: number;
  amountPaid: number;
  outstandingBalance: number;
  agingBucket: string;
  daysPastReference: number;
}

const CHANNELS: readonly PaymentChannel[] = [
  "CASH",
  "CHECK",
  "QR_PH",
  "GCASH",
  "MAYA",
  "CARD",
];

function fmtPhp(val: number): string {
  return `₱${val.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;
}

export function FinanceDashboard() {
  const [activeTab, setActiveTab] = useState<FinanceTab>("pos");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [cases, setCases] = useState<FuneralCaseRecord[]>([]);
  const [contracts, setContracts] = useState<PreNeedContractRecord[]>([]);
  const [agingRows, setAgingRows] = useState<AgingRow[]>([]);
  const [totalReceivables, setTotalReceivables] = useState(0);
  const [activeReceipt, setActiveReceipt] = useState<OfficialReceiptRecord | null>(null);

  // POS Form
  const [posCustomerId, setPosCustomerId] = useState("");
  const [posLink, setPosLink] = useState("");
  const [posPayer, setPosPayer] = useState("");
  const [posParticulars, setPosParticulars] = useState("Funeral Service Walk-In Payment");
  const [posChannel, setPosChannel] = useState<PaymentChannel>("CASH");
  const [posAmount, setPosAmount] = useState("22500");

  // Ledger & Report Filters
  const [channelFilter, setChannelFilter] = useState<string>("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const loadFinance = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (startDate) qs.set("startDate", startDate);
      if (endDate) qs.set("endDate", endDate);
      const qStr = qs.toString() ? `?${qs.toString()}` : "";

      const [pRes, cuRes, fcRes, pnRes, agRes] = await Promise.all([
        fetch(`/api/payments${qStr}`, { cache: "no-store" }),
        fetch("/api/customers", { cache: "no-store" }),
        fetch("/api/funeral-cases", { cache: "no-store" }),
        fetch("/api/pre-need", { cache: "no-store" }),
        fetch("/api/reports/aging", { cache: "no-store" }),
      ]);

      if (pRes.ok) {
        const d = (await pRes.json()) as { payments: PaymentRecord[] };
        setPayments(d.payments || []);
      }
      if (cuRes.ok) {
        const d = (await cuRes.json()) as { customers: CustomerRecord[] };
        setCustomers(d.customers || []);
        if (d.customers?.length) {
          setPosCustomerId((p) => p || String(d.customers[0].customerId));
          setPosPayer((p) => p || d.customers[0].fullName);
        }
      }
      if (fcRes.ok) {
        const d = (await fcRes.json()) as { cases: FuneralCaseRecord[] };
        setCases(d.cases || []);
      }
      if (pnRes.ok) {
        const d = (await pnRes.json()) as { contracts: PreNeedContractRecord[] };
        setContracts(d.contracts || []);
      }
      if (agRes.ok) {
        const d = (await agRes.json()) as {
          summary: { totalReceivables: number };
          rows: AgingRow[];
        };
        setAgingRows(d.rows || []);
        setTotalReceivables(d.summary?.totalReceivables ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    void loadFinance();
  }, [loadFinance]);

  useDatabaseSync(loadFinance);

  const verifiedPayments = useMemo(
    () => payments.filter((p) => p.verificationStatus === "VERIFIED"),
    [payments]
  );

  const totalCollected = useMemo(
    () => verifiedPayments.reduce((sum, p) => sum + p.amount, 0),
    [verifiedPayments]
  );

  const pendingXeroCount = useMemo(
    () =>
      verifiedPayments.filter((p) => p.xeroSyncStatus === "PENDING").length,
    [verifiedPayments]
  );

  const filteredPayments = useMemo(() => {
    if (channelFilter === "ALL") return payments;
    return payments.filter((p) => p.paymentChannel === channelFilter);
  }, [payments, channelFilter]);

  async function handleRecordWalkIn(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    let caseId: number | null = null;
    let contractId: number | null = null;
    if (posLink.startsWith("case:")) caseId = Number(posLink.slice(5));
    if (posLink.startsWith("contract:")) contractId = Number(posLink.slice(9));

    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "DIRECT_POS",
        customerId: Number(posCustomerId),
        caseId,
        contractId,
        payerName: posPayer,
        particulars: posParticulars,
        paymentChannel: posChannel,
        amount: Number(posAmount),
      }),
    });
    const d = (await res.json()) as {
      ok: boolean;
      error?: string;
      receipt?: OfficialReceiptRecord;
    };
    if (!res.ok || !d.ok || !d.receipt) {
      setNotice(d.error || "Failed to post walk-in POS payment.");
      return;
    }

    setActiveReceipt(d.receipt);
    setNotice(
      `Issued Official Receipt ${d.receipt.receiptNumber} (${fmtPhp(d.receipt.amount)} via ${d.receipt.paymentChannel}).`
    );
    emitDatabaseSync("payments");
    await loadFinance();
  }

  async function handleOpenReceipt(receiptIdOrNo: number | string) {
    const res = await fetch(`/api/receipts/${encodeURIComponent(String(receiptIdOrNo))}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const d = (await res.json()) as { receipt: OfficialReceiptRecord };
      setActiveReceipt(d.receipt);
    }
  }

  async function handleVerifyOrVoid(paymentId: number, status: "VERIFIED" | "VOIDED") {
    const res = await fetch(`/api/payments/${paymentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verificationStatus: status }),
    });
    if (res.ok) {
      setNotice(`Payment #${paymentId} marked as ${status}.`);
      emitDatabaseSync("payments");
      await loadFinance();
    }
  }

  async function handleSyncXero() {
    const res = await fetch("/api/payments/sync-xero", { method: "POST" });
    const d = (await res.json()) as { ok: boolean; syncedCount?: number };
    if (res.ok && d.ok) {
      setNotice(
        `Simulated Xero v2.0 journal batch posted for ${d.syncedCount} verified payment(s).`
      );
      emitDatabaseSync("payments");
      await loadFinance();
    }
  }

  const reportQuery = new URLSearchParams();
  if (startDate) reportQuery.set("startDate", startDate);
  if (endDate) reportQuery.set("endDate", endDate);
  reportQuery.set("format", "csv");

  return (
    <div className="flex flex-col gap-6">
      {/* KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">VERIFIED COLLECTIONS</p>
          <p className="mt-2 font-serif text-[28px] font-semibold tabular-nums text-[#062f58]">
            {fmtPhp(totalCollected)}
          </p>
          <p className="mt-1 font-sans text-[12px] text-[#309a62]">
            {verifiedPayments.length} verified receipts
          </p>
        </div>
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">OUTSTANDING RECEIVABLES</p>
          <p className="mt-2 font-serif text-[28px] font-semibold tabular-nums text-[#0a5b91]">
            {fmtPhp(totalReceivables)}
          </p>
          <p className="mt-1 font-sans text-[12px] text-[#475569]">
            {agingRows.length} active receivable accounts
          </p>
        </div>
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">PENDING XERO JOURNALS</p>
          <p className="mt-2 font-serif text-[28px] font-semibold tabular-nums text-[#062f58]">
            {pendingXeroCount}
          </p>
          <p className="mt-1 font-sans text-[12px] text-[#475569]">Simulated OAuth 2.0 batch</p>
        </div>
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">HMAC-VERIFIED GATEWAY</p>
          <p className="mt-2 font-serif text-[28px] font-semibold tabular-nums text-[#309a62]">
            {payments.filter((p) => p.hmacVerified).length}
          </p>
          <p className="mt-1 font-sans text-[12px] text-[#475569]">QR Ph / GCash / Maya / Card</p>
        </div>
      </section>

      {notice && (
        <div
          role="status"
          className="no-print flex items-center justify-between rounded-[12px] border border-[#309a62]/45 bg-[#309a62]/10 px-4 py-3 font-sans text-[13.5px] font-medium text-[#062f58]"
        >
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="cursor-pointer font-bold">
            ✕
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="no-print flex flex-wrap gap-2 rounded-[14px] border border-[#a0dbf3]/80 bg-white p-2">
        {(
          [
            { id: "pos", label: "Walk-In Cashier POS" },
            { id: "ledger", label: `Payments & Xero Ledger (${payments.length})` },
            { id: "reports", label: "Sales & Receivable Aging Reports" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`cursor-pointer rounded-[10px] px-4 py-2 font-sans text-[13px] font-semibold ${
              activeTab === t.id
                ? "bg-[#062f58] text-white"
                : "text-[#062f58] hover:bg-[#a0dbf3]/25"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && <div className="h-[220px] animate-pulse rounded-[16px] bg-[#a0dbf3]/20" />}

      {/* TAB 1: WALK-IN POS */}
      {!loading && activeTab === "pos" && (
        <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-6">
          <h2 className="font-serif text-[22px] font-semibold text-[#062f58]">
            Walk-In Cashier POS &amp; 80mm Official Receipt Issuance
          </h2>
          <form onSubmit={handleRecordWalkIn} className="mt-4 grid grid-cols-1 gap-4 font-sans text-[13.5px] md:grid-cols-2">
            <div>
              <label className="font-semibold text-[#062f58]">Customer Account</label>
              <select
                value={posCustomerId}
                onChange={(e) => {
                  setPosCustomerId(e.target.value);
                  const found = customers.find((c) => String(c.customerId) === e.target.value);
                  if (found) setPosPayer(found.fullName);
                }}
                className="mt-1 h-[42px] w-full rounded-[10px] border border-[#94a3b8] bg-white px-3"
              >
                {customers.map((c) => (
                  <option key={c.customerId} value={c.customerId}>
                    {c.fullName} ({c.email})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-[#062f58]">Link to Funeral Case or Pre-Need Contract</label>
              <select
                value={posLink}
                onChange={(e) => setPosLink(e.target.value)}
                className="mt-1 h-[42px] w-full rounded-[10px] border border-[#94a3b8] bg-white px-3"
              >
                <option value="">General Walk-In Payment</option>
                {cases.map((fc) => (
                  <option key={fc.caseId} value={`case:${fc.caseId}`}>
                    Case {fc.caseNumber} — {fc.deceasedFullName}
                  </option>
                ))}
                {contracts.map((c) => (
                  <option key={c.contractId} value={`contract:${c.contractId}`}>
                    Contract {c.contractNumber} — {c.customerName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-[#062f58]">Payer Name on Official Receipt</label>
              <input
                type="text"
                required
                value={posPayer}
                onChange={(e) => setPosPayer(e.target.value)}
                className="mt-1 h-[42px] w-full rounded-[10px] border border-[#94a3b8] px-3"
              />
            </div>
            <div>
              <label className="font-semibold text-[#062f58]">Payment Channel</label>
              <select
                value={posChannel}
                onChange={(e) => setPosChannel(e.target.value as PaymentChannel)}
                className="mt-1 h-[42px] w-full rounded-[10px] border border-[#94a3b8] bg-white px-3"
              >
                {CHANNELS.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-[#062f58]">Particulars</label>
              <input
                type="text"
                required
                value={posParticulars}
                onChange={(e) => setPosParticulars(e.target.value)}
                className="mt-1 h-[42px] w-full rounded-[10px] border border-[#94a3b8] px-3"
              />
            </div>
            <div>
              <label className="font-semibold text-[#062f58]">Amount (PHP)</label>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                value={posAmount}
                onChange={(e) => setPosAmount(e.target.value)}
                className="mt-1 h-[42px] w-full rounded-[10px] border border-[#94a3b8] px-3 font-mono font-semibold"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                className="h-[44px] cursor-pointer rounded-[10px] bg-[#062f58] px-6 font-semibold text-white hover:bg-[#0a5b91]"
              >
                Post Payment &amp; Open 80mm Official Receipt
              </button>
            </div>
          </form>
        </section>
      )}

      {/* TAB 2: LEDGER & XERO SYNC */}
      {!loading && activeTab === "ledger" && (
        <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={channelFilter}
                onChange={(e) => setChannelFilter(e.target.value)}
                className="h-[36px] rounded-[8px] border border-[#a0dbf3] bg-white px-3 text-[13px]"
              >
                <option value="ALL">All Channels</option>
                {CHANNELS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-[36px] rounded-[8px] border border-[#a0dbf3] px-2.5 text-[12.5px]"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-[36px] rounded-[8px] border border-[#a0dbf3] px-2.5 text-[12.5px]"
              />
            </div>
            <button
              type="button"
              disabled={pendingXeroCount === 0}
              onClick={handleSyncXero}
              className="h-[38px] cursor-pointer rounded-[9px] bg-[#309a62] px-4 font-sans text-[13px] font-semibold text-white hover:bg-[#062f58] disabled:opacity-50"
            >
              Sync {pendingXeroCount} Pending to Xero (Simulated)
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left font-sans text-[13px]">
              <thead>
                <tr className="border-b border-[#a0dbf3] bg-[#a0dbf3]/15 text-[11.5px] font-semibold text-[#062f58]">
                  <th className="p-2.5">OR NUMBER</th>
                  <th className="p-2.5">PAYER / PARTICULARS</th>
                  <th className="p-2.5">CHANNEL</th>
                  <th className="p-2.5">AMOUNT</th>
                  <th className="p-2.5">STATUS / XERO</th>
                  <th className="p-2.5">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#a0dbf3]/40">
                {filteredPayments.map((p) => (
                  <tr key={p.paymentId}>
                    <td className="p-2.5 font-mono font-semibold text-[#062f58]">
                      {p.receiptNumber || `PAY-${p.paymentId}`}
                      <div className="text-[11px] font-normal text-[#475569]">{p.paidAt}</div>
                    </td>
                    <td className="p-2.5">
                      <p className="font-semibold text-[#062f58]">{p.payerName}</p>
                      <p className="text-[12px] text-[#475569]">{p.particulars}</p>
                    </td>
                    <td className="p-2.5 font-mono text-[12px] text-[#0a5b91]">{p.paymentChannel}</td>
                    <td className="p-2.5 font-serif text-[15px] font-semibold tabular-nums text-[#062f58]">
                      {fmtPhp(p.amount)}
                    </td>
                    <td className="p-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10.5px] font-bold ${
                          p.verificationStatus === "VERIFIED"
                            ? "bg-[#309a62]/15 text-[#309a62]"
                            : "bg-[#a0dbf3]/35 text-[#062f58]"
                        }`}
                      >
                        {p.verificationStatus}
                      </span>
                      <div className="mt-1 font-mono text-[10.5px] text-[#475569]">
                        Xero: {p.xeroSyncStatus}
                      </div>
                    </td>
                    <td className="p-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        {p.receiptId && (
                          <button
                            type="button"
                            onClick={() => handleOpenReceipt(p.receiptId!)}
                            className="cursor-pointer rounded-[7px] border border-[#0a5b91]/40 px-2.5 py-1 text-[11.5px] font-semibold text-[#062f58] hover:bg-[#a0dbf3]/25"
                          >
                            80mm OR
                          </button>
                        )}
                        {p.verificationStatus !== "VERIFIED" && (
                          <button
                            type="button"
                            onClick={() => handleVerifyOrVoid(p.paymentId, "VERIFIED")}
                            className="cursor-pointer rounded-[7px] bg-[#309a62] px-2.5 py-1 text-[11.5px] font-semibold text-white"
                          >
                            Verify
                          </button>
                        )}
                        {p.verificationStatus !== "VOIDED" && (
                          <button
                            type="button"
                            onClick={() => handleVerifyOrVoid(p.paymentId, "VOIDED")}
                            className="cursor-pointer rounded-[7px] border border-[#062f58]/30 px-2 py-1 text-[11.5px] font-semibold text-[#062f58]"
                          >
                            Void
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: SALES & RECEIVABLE AGING REPORTS */}
      {!loading && activeTab === "reports" && (
        <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-[22px] font-semibold text-[#062f58]">
                Sales &amp; Receivable Aging Reports
              </h2>
              <p className="font-sans text-[13px] text-[#475569]">
                Database-computed totals with RFC 4180 CSV export and A4 print layout.
              </p>
            </div>
            <div className="no-print flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => window.open(`/api/reports/sales?${reportQuery.toString()}`, "_self")}
                className="inline-flex h-[38px] cursor-pointer items-center rounded-[9px] bg-[#062f58] px-4 font-sans text-[13px] font-semibold text-white hover:bg-[#0a5b91]"
              >
                Export Sales CSV
              </button>
              <button
                type="button"
                onClick={() => window.open("/api/reports/aging?format=csv", "_self")}
                className="inline-flex h-[38px] cursor-pointer items-center rounded-[9px] bg-[#0a5b91] px-4 font-sans text-[13px] font-semibold text-white hover:bg-[#062f58]"
              >
                Export Aging CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-[38px] cursor-pointer items-center rounded-[9px] border border-[#a0dbf3] px-4 font-sans text-[13px] font-semibold text-[#062f58]"
              >
                Print Report
              </button>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-left font-sans text-[13px]">
              <thead>
                <tr className="border-b border-[#a0dbf3] bg-[#a0dbf3]/15 text-[11.5px] font-semibold text-[#062f58]">
                  <th className="p-2.5">REFERENCE</th>
                  <th className="p-2.5">CUSTOMER</th>
                  <th className="p-2.5">ACCOUNT / PLAN</th>
                  <th className="p-2.5">TOTAL</th>
                  <th className="p-2.5">PAID</th>
                  <th className="p-2.5">OUTSTANDING</th>
                  <th className="p-2.5">AGING BUCKET</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#a0dbf3]/40">
                {agingRows.map((row) => (
                  <tr key={row.referenceNumber}>
                    <td className="p-2.5 font-mono font-semibold text-[#062f58]">
                      {row.referenceNumber}
                    </td>
                    <td className="p-2.5 font-medium text-[#062f58]">{row.customerName}</td>
                    <td className="p-2.5 text-[#475569]">{row.planOrPackage}</td>
                    <td className="p-2.5 tabular-nums">{fmtPhp(row.totalAmount)}</td>
                    <td className="p-2.5 tabular-nums text-[#309a62]">{fmtPhp(row.amountPaid)}</td>
                    <td className="p-2.5 font-semibold tabular-nums text-[#0a5b91]">
                      {fmtPhp(row.outstandingBalance)}
                    </td>
                    <td className="p-2.5">
                      <span className="rounded-full bg-[#a0dbf3]/30 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#062f58]">
                        {row.agingBucket} ({row.daysPastReference}d)
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <PrintableReceiptModal
        receipt={activeReceipt}
        onClose={() => setActiveReceipt(null)}
      />
    </div>
  );
}
