"use client";

import { FormEvent, useMemo, useState } from "react";
import {
  INITIAL_TRANSACTIONS,
  MONTHLY_REVENUE_SERIES,
  formatPhp,
  type PaymentTransaction,
} from "@/lib/workspace-data";

type FinanceTab = "pos" | "ledger" | "xero";

export function FinanceDashboard() {
  const [activeTab, setActiveTab] = useState<FinanceTab>("pos");
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([
    ...INITIAL_TRANSACTIONS,
  ]);
  const [channelFilter, setChannelFilter] = useState<string>("All");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Walk-In POS Form state
  const [payerName, setPayerName] = useState("Teresa Villanueva");
  const [refCode, setRefCode] = useState("EC-SVC-2026-0043");
  const [description, setDescription] = useState(
    "Standard Dignity Package — Initial Deposit"
  );
  const [channel, setChannel] = useState<PaymentTransaction["channel"]>("Cash");
  const [amountStr, setAmountStr] = useState("22500");

  const nextReceiptSeq = 10483 + (transactions.length - INITIAL_TRANSACTIONS.length);
  const nextReceiptNo = `EC-OR-2026-${nextReceiptSeq}`;
  const parsedAmount = Number(amountStr) || 0;

  const totalCollected = useMemo(
    () => transactions.reduce((sum, tx) => sum + tx.amount, 0),
    [transactions]
  );
  const pendingXeroCount = transactions.filter(
    (t) => t.xeroStatus === "Pending Sync"
  ).length;
  const hmacVerifiedCount = transactions.filter((t) => t.hmacVerified).length;

  const filteredTx = useMemo(() => {
    if (channelFilter === "All") return transactions;
    return transactions.filter((tx) => tx.channel === channelFilter);
  }, [transactions, channelFilter]);

  function handleRecordWalkIn(e: FormEvent) {
    e.preventDefault();
    if (!payerName.trim() || parsedAmount <= 0) return;

    const newTx: PaymentTransaction = {
      id: `TX-${nextReceiptSeq}`,
      receiptNo: nextReceiptNo,
      caseOrContract: refCode,
      payerName: payerName.trim(),
      description: description.trim() || "Funeral Service Payment",
      channel,
      amount: parsedAmount,
      timestamp: "30 Dec 2026 · Just now",
      hmacVerified: channel !== "Cash" && channel !== "Check",
      xeroStatus: "Pending Sync",
    };

    setTransactions((prev) => [newTx, ...prev]);
    setStatusMessage(
      `Official Receipt ${newTx.receiptNo} issued for ${newTx.payerName} (${formatPhp(newTx.amount)} via ${newTx.channel}). Queued for 80mm thermal printer & Xero journal sync.`
    );
  }

  function handleSyncXero() {
    if (pendingXeroCount === 0) return;
    let seq = 9413;
    setTransactions((prev) =>
      prev.map((tx) =>
        tx.xeroStatus === "Pending Sync"
          ? { ...tx, xeroStatus: "Synced", xeroJournalId: `XRO-JRN-${seq++}` }
          : tx
      )
    );
    setStatusMessage(
      `Successfully posted ${pendingXeroCount} pending payment journal(s) to Xero Accounting v2.0 (MCC Funeral Corp — Mati City tenant).`
    );
  }

  // Compute max monthly total for clean SVG chart scaling
  const chartMax = Math.max(
    ...MONTHLY_REVENUE_SERIES.map((d) =>
      Math.max(d.atNeed + d.preNeed + d.memorials, d.target)
    )
  );
  const decPoint = MONTHLY_REVENUE_SERIES[MONTHLY_REVENUE_SERIES.length - 1];
  const decTotal = decPoint.atNeed + decPoint.preNeed + decPoint.memorials;

  return (
    <div className="flex flex-col gap-6">
      {/* KPI Cards */}
      <section aria-label="Finance key metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5 shadow-[0_6px_20px_rgba(6,47,88,0.04)]">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">
            RECENT COLLECTIONS
          </p>
          <p className="mt-2 font-serif text-[28px] font-semibold leading-none tabular-nums text-[#062f58]">
            {formatPhp(totalCollected)}
          </p>
          <p className="mt-2 font-sans text-[12.5px] font-medium text-[#309a62]">
            {transactions.length} Official Receipts logged
          </p>
        </div>

        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5 shadow-[0_6px_20px_rgba(6,47,88,0.04)]">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">
            NEXT OR SEQUENCE
          </p>
          <p className="mt-2 font-mono text-[22px] font-bold leading-none text-[#062f58]">
            {nextReceiptNo}
          </p>
          <p className="mt-2 font-sans text-[12.5px] text-[#475569]">
            80mm Thermal Printer Ready
          </p>
        </div>

        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5 shadow-[0_6px_20px_rgba(6,47,88,0.04)]">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">
            PAYMONGO HMAC VERIFIED
          </p>
          <p className="mt-2 font-serif text-[28px] font-semibold leading-none tabular-nums text-[#062f58]">
            {hmacVerifiedCount}
          </p>
          <p className="mt-2 font-sans text-[12.5px] text-[#475569]">
            QR Ph, GCash &amp; Maya settlements
          </p>
        </div>

        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5 shadow-[0_6px_20px_rgba(6,47,88,0.04)]">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">
            XERO SYNC QUEUE
          </p>
          <p className="mt-2 font-serif text-[28px] font-semibold leading-none tabular-nums text-[#062f58]">
            {pendingXeroCount}
          </p>
          <p className="mt-2 font-sans text-[12.5px] text-[#0a5b91]">
            {pendingXeroCount === 0
              ? "All journals reconciled ✓"
              : "Pending journal posting"}
          </p>
        </div>
      </section>

      {/* Tabs + Quick Sync Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Finance modules"
          className="inline-flex flex-wrap gap-1.5 rounded-[12px] border border-[#a0dbf3]/85 bg-white p-1.5"
        >
          {(
            [
              { id: "pos", label: "Walk-In POS & 80mm Receipt" },
              { id: "ledger", label: "Settlements & OR Ledger" },
              { id: "xero", label: "Xero Sync & Revenue Chart" },
            ] as const
          ).map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`cursor-pointer rounded-[9px] px-4 py-2 font-sans text-[13.5px] font-semibold transition-colors ${
                  selected
                    ? "bg-[#062f58] text-white"
                    : "text-[#475569] hover:bg-[#a0dbf3]/20 hover:text-[#062f58]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleSyncXero}
          disabled={pendingXeroCount === 0}
          className={`inline-flex h-[42px] items-center gap-2 rounded-[10px] px-4 font-sans text-[13.5px] font-semibold transition-colors ${
            pendingXeroCount > 0
              ? "cursor-pointer bg-[#309a62] text-white hover:bg-[#062f58]"
              : "cursor-not-allowed bg-[#a0dbf3]/35 text-[#475569]"
          }`}
        >
          Sync Pending to Xero ({pendingXeroCount})
        </button>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-[14px] border border-[#309a62]/45 bg-[#309a62]/10 px-4 py-3 font-sans text-[13.5px] text-[#062f58]"
        >
          <p className="font-medium">{statusMessage}</p>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="shrink-0 cursor-pointer text-[12px] font-semibold text-[#0a5b91] hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: Walk-In POS & 80mm Receipt */}
      {activeTab === "pos" && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.25fr_1fr]">
          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-6 shadow-[0_8px_24px_rgba(6,47,88,0.04)]">
            <h2 className="font-serif text-[22px] font-semibold text-[#062f58]">
              Record Walk-In / Counter Payment
            </h2>
            <p className="mt-1 font-sans text-[13px] text-[#475569]">
              Issues a sequential Official Receipt and previews the 80mm thermal slip in real time.
            </p>

            <form onSubmit={handleRecordWalkIn} className="mt-5 flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="pos-payer" className="font-sans text-[13px] font-semibold text-[#062f58]">
                    Payer / Family Representative
                  </label>
                  <input
                    id="pos-payer"
                    required
                    value={payerName}
                    onChange={(e) => setPayerName(e.target.value)}
                    className="h-[44px] rounded-[10px] border border-[#a0dbf3] px-3.5 font-sans text-[14px] text-[#062f58] focus:border-[#0a5b91] focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="pos-ref" className="font-sans text-[13px] font-semibold text-[#062f58]">
                    Case or Pre-Need Contract
                  </label>
                  <select
                    id="pos-ref"
                    value={refCode}
                    onChange={(e) => setRefCode(e.target.value)}
                    className="h-[44px] rounded-[10px] border border-[#a0dbf3] bg-white px-3 font-mono text-[13px] text-[#062f58]"
                  >
                    <option value="EC-SVC-2026-0043">EC-SVC-2026-0043 (Villanueva)</option>
                    <option value="EC-SVC-2026-0044">EC-SVC-2026-0044 (Reyes)</option>
                    <option value="IC-PN-2026-8821">IC-PN-2026-8821 (Santos Pre-Need)</option>
                    <option value="IC-PN-2026-7904">IC-PN-2026-7904 (Flores Pre-Need)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="pos-desc" className="font-sans text-[13px] font-semibold text-[#062f58]">
                  Payment Particulars
                </label>
                <input
                  id="pos-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="h-[44px] rounded-[10px] border border-[#a0dbf3] px-3.5 font-sans text-[14px] text-[#062f58] focus:border-[#0a5b91] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="pos-channel" className="font-sans text-[13px] font-semibold text-[#062f58]">
                    Payment Channel
                  </label>
                  <select
                    id="pos-channel"
                    value={channel}
                    onChange={(e) =>
                      setChannel(e.target.value as PaymentTransaction["channel"])
                    }
                    className="h-[44px] rounded-[10px] border border-[#a0dbf3] bg-white px-3 font-sans text-[14px] text-[#062f58]"
                  >
                    <option value="Cash">Cash (Menzi Counter)</option>
                    <option value="Check">Manager&apos;s / Dated Check</option>
                    <option value="QR Ph">QR Ph (PayMongo)</option>
                    <option value="GCash">GCash (PayMongo)</option>
                    <option value="Maya">Maya (PayMongo)</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="pos-amount" className="font-sans text-[13px] font-semibold text-[#062f58]">
                    Amount Tendered (PHP)
                  </label>
                  <input
                    id="pos-amount"
                    type="number"
                    min="100"
                    step="50"
                    required
                    value={amountStr}
                    onChange={(e) => setAmountStr(e.target.value)}
                    className="h-[44px] rounded-[10px] border border-[#a0dbf3] px-3.5 font-mono text-[14.5px] font-semibold tabular-nums text-[#062f58] focus:border-[#0a5b91] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="mt-1 inline-flex h-[46px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#062f58] px-5 font-sans text-[14.5px] font-semibold text-white transition-colors hover:bg-[#0a5b91]"
              >
                Record Payment &amp; Issue {nextReceiptNo}
              </button>
            </form>
          </section>

          {/* Live 80mm Thermal Receipt Preview */}
          <aside className="rounded-[18px] border border-[#a0dbf3]/85 bg-white p-6 shadow-[0_12px_30px_rgba(6,47,88,0.07)]">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-sans text-[12px] font-semibold tracking-[0.06em] text-[#0a5b91]">
                80MM THERMAL RECEIPT PREVIEW
              </span>
              <span className="rounded-full bg-[#309a62]/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#062f58]">
                READY
              </span>
            </div>

            <div className="rounded-[12px] border border-dashed border-[#0a5b91]/45 bg-[#a0dbf3]/10 p-5 font-mono text-[12px] leading-[1.6] text-[#062f58]">
              <div className="text-center">
                <p className="text-[13.5px] font-bold">MCC FUNERAL CORPORATION</p>
                <p className="text-[11px] text-[#475569]">Menzi, Mati City, Davao Oriental</p>
                <p className="text-[11px] text-[#475569]">EternaCare — Care Beyond a Lifetime.</p>
              </div>
              <div className="my-3 border-t border-dashed border-[#0a5b91]/40" />
              <div className="flex justify-between">
                <span>OFFICIAL RECEIPT:</span>
                <span className="font-bold">{nextReceiptNo}</span>
              </div>
              <div className="flex justify-between">
                <span>REF / CASE:</span>
                <span>{refCode}</span>
              </div>
              <div className="flex justify-between">
                <span>PAYER:</span>
                <span className="font-semibold">{payerName || "—"}</span>
              </div>
              <div className="flex justify-between">
                <span>CHANNEL:</span>
                <span>{channel}</span>
              </div>
              <div className="my-3 border-t border-dashed border-[#0a5b91]/40" />
              <p className="text-[11.5px] text-[#475569]">{description || "Funeral Service Payment"}</p>
              <div className="mt-2 flex items-baseline justify-between text-[14px] font-bold">
                <span>TOTAL PAID:</span>
                <span className="tabular-nums">{formatPhp(parsedAmount)}</span>
              </div>
              <div className="my-3 border-t border-dashed border-[#0a5b91]/40" />
              <div className="flex justify-between text-[11px] text-[#475569]">
                <span>Cashier: R. Mendoza</span>
                <span>UTC+8 · Mati</span>
              </div>
              <p className="mt-2 text-center text-[10.5px] text-[#0a5b91]">
                R.A. 10173 Protected · Auto-queued for Xero v2.0
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* TAB 2: PayMongo Settlements & OR Ledger */}
      {activeTab === "ledger" && (
        <section className="overflow-hidden rounded-[18px] border border-[#a0dbf3]/80 bg-white shadow-[0_8px_24px_rgba(6,47,88,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#a0dbf3]/60 px-6 py-4">
            <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
              Official Receipts &amp; PayMongo Settlement Ledger
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {["All", "QR Ph", "GCash", "Maya", "Cash", "Check"].map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setChannelFilter(ch)}
                  className={`cursor-pointer rounded-full px-3 py-1 font-sans text-[12px] font-semibold transition-colors ${
                    channelFilter === ch
                      ? "bg-[#062f58] text-white"
                      : "bg-[#a0dbf3]/20 text-[#062f58] hover:bg-[#a0dbf3]/35"
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left font-sans text-[13.5px]">
              <thead>
                <tr className="border-b border-[#a0dbf3]/60 bg-[#a0dbf3]/15 text-[11.5px] font-semibold text-[#062f58]">
                  <th scope="col" className="px-5 py-3">OFFICIAL RECEIPT</th>
                  <th scope="col" className="px-4 py-3">PAYER &amp; PARTICULARS</th>
                  <th scope="col" className="px-4 py-3">CHANNEL</th>
                  <th scope="col" className="px-4 py-3 text-right">AMOUNT</th>
                  <th scope="col" className="px-4 py-3">VERIFICATION</th>
                  <th scope="col" className="px-5 py-3 text-right">XERO SYNC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#a0dbf3]/45">
                {filteredTx.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#a0dbf3]/10">
                    <td className="px-5 py-3.5">
                      <p className="font-mono text-[12.5px] font-semibold text-[#0a5b91]">
                        {tx.receiptNo}
                      </p>
                      <p className="font-mono text-[11px] text-[#475569]">
                        {tx.caseOrContract}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#062f58]">{tx.payerName}</p>
                      <p className="text-[12px] text-[#475569]">{tx.description}</p>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-[#062f58]">
                      {tx.channel}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-[#062f58]">
                      {formatPhp(tx.amount)}
                    </td>
                    <td className="px-4 py-3.5">
                      {tx.hmacVerified ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#309a62]/45 bg-[#309a62]/12 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#062f58]">
                          <span className="size-[6px] rounded-full bg-[#309a62]" />
                          HMAC Verified
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-[#a0dbf3]/25 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#062f58]">
                          Counter Receipt
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {tx.xeroStatus === "Synced" ? (
                        <span className="font-mono text-[11.5px] font-semibold text-[#309a62]">
                          {tx.xeroJournalId}
                        </span>
                      ) : (
                        <span className="rounded-full bg-[#062f58] px-2.5 py-0.5 text-[11px] font-semibold text-[#74d0ea]">
                          Pending Sync
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: Xero Sync & Plain-SVG Stacked Revenue Chart */}
      {activeTab === "xero" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr]">
          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-6 shadow-[0_8px_24px_rgba(6,47,88,0.04)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
                  6-Month Collections Breakdown (PHP)
                </h2>
                <p className="font-sans text-[13px] text-[#475569]">
                  Planning sample series synced nightly from MySQL to Xero Accounting v2.0.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 font-sans text-[12px] font-medium text-[#062f58]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-[10px] rounded-xs bg-[#062f58]" /> At-Need
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-[10px] rounded-xs bg-[#0a5b91]" /> Pre-Need
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-[10px] rounded-xs bg-[#74d0ea]" /> Memorials
                </span>
              </div>
            </div>

            {/* Clean Plain-SVG Stacked Bar Chart */}
            <div className="mt-6 overflow-x-auto">
              <svg
                role="img"
                aria-label="Six-month stacked collections chart from July to December"
                viewBox="0 0 600 240"
                className="h-[240px] w-full min-w-[460px]"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                  const y = 200 - ratio * 170;
                  const valK = Math.round((chartMax * ratio) / 1000);
                  return (
                    <g key={ratio}>
                      <line
                        x1="54"
                        y1={y}
                        x2="585"
                        y2={y}
                        stroke="#A0DBF3"
                        strokeOpacity="0.55"
                        strokeDasharray={ratio === 0 ? undefined : "4 4"}
                      />
                      <text
                        x="46"
                        y={y + 4}
                        textAnchor="end"
                        fontSize="10.5"
                        fill="#475569"
                        fontFamily="ui-monospace, monospace"
                      >
                        ₱{valK}k
                      </text>
                    </g>
                  );
                })}

                {MONTHLY_REVENUE_SERIES.map((d, idx) => {
                  const x = 82 + idx * 84;
                  const barW = 42;
                  const scale = 170 / chartMax;
                  const hAtNeed = d.atNeed * scale;
                  const hPreNeed = d.preNeed * scale;
                  const hMem = d.memorials * scale;
                  const total = d.atNeed + d.preNeed + d.memorials;
                  const yAtNeed = 200 - hAtNeed;
                  const yPreNeed = yAtNeed - hPreNeed;
                  const yMem = yPreNeed - hMem;

                  return (
                    <g key={d.month}>
                      <rect x={x} y={yAtNeed} width={barW} height={hAtNeed} fill="#062F58" />
                      <rect x={x} y={yPreNeed} width={barW} height={hPreNeed} fill="#0A5B91" />
                      <rect
                        x={x}
                        y={yMem}
                        width={barW}
                        height={hMem}
                        rx="4"
                        fill="#74D0EA"
                      />
                      <text
                        x={x + barW / 2}
                        y={yMem - 6}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="700"
                        fill="#062F58"
                        fontFamily="ui-monospace, monospace"
                      >
                        ₱{Math.round(total / 1000)}k
                      </text>
                      <text
                        x={x + barW / 2}
                        y="222"
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="600"
                        fill="#062F58"
                        fontFamily="system-ui, sans-serif"
                      >
                        {d.month}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </section>

          <section className="flex flex-col justify-between rounded-[18px] border border-[#0a5b91]/30 bg-[#062f58] p-6 text-white">
            <div>
              <span className="rounded-full bg-[#0a5b91] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#74d0ea]">
                XERO ACCOUNTING v2.0
              </span>
              <h2 className="mt-2 font-serif text-[20px] font-semibold text-white">
                December Closing Summary
              </h2>
              <div className="mt-4 flex flex-col gap-2.5 font-sans text-[13.5px]">
                <div className="flex justify-between">
                  <span className="text-[#a0dbf3]">At-Need Funeral Services</span>
                  <span className="font-semibold tabular-nums">{formatPhp(decPoint.atNeed)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#a0dbf3]">Pre-Need Installments</span>
                  <span className="font-semibold tabular-nums">{formatPhp(decPoint.preNeed)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#a0dbf3]">Memorial Catalog Add-Ons</span>
                  <span className="font-semibold tabular-nums">{formatPhp(decPoint.memorials)}</span>
                </div>
                <div className="my-1.5 h-px bg-[#0a5b91]" />
                <div className="flex items-baseline justify-between">
                  <span className="font-semibold text-[#74d0ea]">Computed Total</span>
                  <span className="font-serif text-[24px] font-semibold tabular-nums text-white">
                    {formatPhp(decTotal)}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSyncXero}
              disabled={pendingXeroCount === 0}
              className={`mt-5 inline-flex h-[44px] w-full items-center justify-center rounded-[10px] font-sans text-[14px] font-semibold transition-colors ${
                pendingXeroCount > 0
                  ? "cursor-pointer bg-[#309a62] text-white hover:bg-[#74d0ea] hover:text-[#062f58]"
                  : "cursor-not-allowed bg-[#0a5b91]/60 text-[#a0dbf3]"
              }`}
            >
              {pendingXeroCount > 0
                ? `Post ${pendingXeroCount} Pending Journal(s) to Xero`
                : "All Journals Reconciled in Xero ✓"}
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
