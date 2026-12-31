"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { PrintableReceiptModal } from "@/components/shared/PrintableReceiptModal";
import { emitDatabaseSync, useDatabaseSync } from "@/lib/utils/client-sync";
import type {
  OfficialReceiptRecord,
  PaymentChannel,
  PreNeedContractRecord,
  PreNeedInstallmentRecord,
} from "@/types/domain";

type PaymentMethodId = "qrph" | "gcash" | "maya" | "card";
type ModalStep = "closed" | "qr_pending" | "verifying" | "confirmed";

const PAYMENT_METHODS: readonly {
  id: PaymentMethodId;
  channel: PaymentChannel;
  name: string;
  shortBadge: string;
  subtitle: string;
  tag: string;
}[] = [
  {
    id: "qrph",
    channel: "QR_PH",
    name: "QR Ph",
    shortBadge: "QR Ph",
    subtitle: "Scan partial demo QR with any Philippine bank or e-wallet app",
    tag: "Recommended",
  },
  {
    id: "gcash",
    channel: "GCASH",
    name: "GCash",
    shortBadge: "GCash",
    subtitle: "Instant e-wallet confirmation via simulated PayMongo QR",
    tag: "Most used",
  },
  {
    id: "maya",
    channel: "MAYA",
    name: "Maya",
    shortBadge: "Maya",
    subtitle: "Wallet QR or Maya card checkout",
    tag: "Instant",
  },
  {
    id: "card",
    channel: "CARD",
    name: "Credit / Debit Card",
    shortBadge: "PayMongo",
    subtitle: "Visa / Mastercard 3DS sandbox checkout",
    tag: "3DS Secured",
  },
];

const PARTIAL_QR_MODULES: readonly [number, number][] = [
  [8, 0], [10, 0], [12, 0],
  [9, 1], [11, 1],
  [8, 2], [9, 2], [12, 2],
  [10, 3], [11, 3],
  [8, 4], [12, 4],
  [9, 5], [10, 5], [11, 5],
  [0, 8], [2, 8], [4, 8], [5, 8],
  [1, 9], [3, 9], [6, 9],
  [0, 10], [2, 10], [4, 10],
  [1, 11], [5, 11],
  [0, 12], [3, 12], [4, 12], [6, 12],
  [15, 8], [17, 8], [19, 8], [20, 8],
  [16, 9], [18, 9], [20, 9],
  [15, 10], [17, 10], [19, 10],
  [16, 11], [18, 11],
  [15, 12], [19, 12], [20, 12],
  [8, 15], [10, 15], [12, 15],
  [9, 16], [11, 16],
  [8, 17], [12, 17],
  [10, 18], [11, 18],
  [8, 19], [9, 19],
  [10, 20], [12, 20],
];

const GHOST_QR_MODULES: readonly [number, number][] = [
  [14, 14], [16, 14], [18, 14], [20, 14],
  [15, 15], [17, 15], [19, 15],
  [14, 16], [18, 16], [20, 16],
  [15, 17], [17, 17], [19, 17],
  [16, 18], [18, 18], [20, 18],
  [14, 19], [17, 19], [19, 19],
  [15, 20], [18, 20], [20, 20],
];

function PartialDemoQrCode({ channelBadge }: { channelBadge: string }) {
  const cell = 8;
  const pad = 16;

  return (
    <div className="relative mx-auto inline-flex flex-col items-center">
      <div className="relative rounded-[16px] border border-[#a0dbf3] bg-white p-[14px] shadow-[0_8px_24px_rgba(6,47,88,0.08)]">
        <svg
          role="img"
          aria-label={`Non-functional partial demo QR code for ${channelBadge}`}
          width="200"
          height="200"
          viewBox="0 0 200 200"
          className="block rounded-[8px] bg-white"
        >
          <rect x="0" y="0" width="200" height="200" rx="8" fill="#FFFFFF" />
          <g transform={`translate(${pad}, ${pad})`}>
            <rect x="0" y="0" width={cell * 7} height={cell * 7} rx="4" fill="#062F58" />
            <rect x={cell} y={cell} width={cell * 5} height={cell * 5} rx="2" fill="#FFFFFF" />
            <rect x={cell * 2} y={cell * 2} width={cell * 3} height={cell * 3} rx="1.5" fill="#0A5B91" />
          </g>
          <g transform={`translate(${pad + cell * 14}, ${pad})`}>
            <rect x="0" y="0" width={cell * 7} height={cell * 7} rx="4" fill="#062F58" />
            <rect x={cell} y={cell} width={cell * 5} height={cell * 5} rx="2" fill="#FFFFFF" />
            <rect x={cell * 2} y={cell * 2} width={cell * 3} height={cell * 3} rx="1.5" fill="#0A5B91" />
          </g>
          <g transform={`translate(${pad}, ${pad + cell * 14})`}>
            <rect x="0" y="0" width={cell * 7} height={cell * 7} rx="4" fill="#062F58" />
            <rect x={cell} y={cell} width={cell * 5} height={cell * 5} rx="2" fill="#FFFFFF" />
            <rect x={cell * 2} y={cell * 2} width={cell * 3} height={cell * 3} rx="1.5" fill="#0A5B91" />
          </g>
          {PARTIAL_QR_MODULES.map(([col, row], idx) => (
            <rect
              key={`m-${col}-${row}`}
              x={pad + col * cell}
              y={pad + row * cell}
              width={cell - 1}
              height={cell - 1}
              rx="1.5"
              fill={idx % 3 === 0 ? "#0A5B91" : "#062F58"}
            />
          ))}
          {GHOST_QR_MODULES.map(([col, row]) => (
            <rect
              key={`g-${col}-${row}`}
              x={pad + col * cell}
              y={pad + row * cell}
              width={cell - 1}
              height={cell - 1}
              rx="1.5"
              fill="#A0DBF3"
              fillOpacity="0.45"
            />
          ))}
          <rect
            x={pad + cell * 14}
            y={pad + cell * 16.5}
            width={cell * 7}
            height={cell * 2.2}
            rx="4"
            fill="#FFFFFF"
            fillOpacity="0.92"
            stroke="#74D0EA"
            strokeWidth="1"
          />
          <text
            x={pad + cell * 17.5}
            y={pad + cell * 18}
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="700"
            fontFamily="ui-monospace, monospace"
            fill="#0A5B91"
          >
            PARTIAL
          </text>
          <rect
            x="66"
            y="82"
            width="68"
            height="36"
            rx="9"
            fill="#FFFFFF"
            stroke="#0A5B91"
            strokeWidth="1.5"
          />
          <circle cx="77" cy="100" r="3.5" fill="#309A62" />
          <text
            x="104"
            y="103.5"
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fontFamily="system-ui, sans-serif"
            fill="#062F58"
          >
            {channelBadge}
          </text>
        </svg>
      </div>
    </div>
  );
}

export function CheckoutClient() {
  const searchParams = useSearchParams();
  const requestedInstallmentNo = searchParams.get("installment")
    ? Number(searchParams.get("installment"))
    : null;
  const requestedContractId = searchParams.get("contractId")
    ? Number(searchParams.get("contractId"))
    : null;

  const [contract, setContract] = useState<PreNeedContractRecord | null>(null);
  const [installments, setInstallments] = useState<PreNeedInstallmentRecord[]>(
    []
  );
  const [selectedInstallmentNo, setSelectedInstallmentNo] = useState<
    number | null
  >(requestedInstallmentNo);
  const [loading, setLoading] = useState(true);

  const [method, setMethod] = useState<PaymentMethodId>("qrph");
  const [smsReceipt, setSmsReceipt] = useState(true);
  const [emailReceipt, setEmailReceipt] = useState(true);
  const [modalStep, setModalStep] = useState<ModalStep>("closed");
  const [issuedReceipt, setIssuedReceipt] =
    useState<OfficialReceiptRecord | null>(null);
  const [printModalReceipt, setPrintModalReceipt] =
    useState<OfficialReceiptRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(14 * 60 + 59);

  const selectedMethodObj =
    PAYMENT_METHODS.find((m) => m.id === method) ?? PAYMENT_METHODS[0];

  const loadCheckoutTarget = useCallback(async () => {
    try {
      const res = await fetch("/api/pre-need?includeInstallments=true", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = (await res.json()) as {
        contracts: PreNeedContractRecord[];
        installmentsByContract?: Record<number, PreNeedInstallmentRecord[]>;
      };
      const contracts = json.contracts || [];
      if (!contracts.length) return;

      const targetContract =
        (requestedContractId
          ? contracts.find((c) => c.contractId === requestedContractId)
          : null) ?? contracts[0];

      setContract(targetContract);
      const rows =
        json.installmentsByContract?.[targetContract.contractId] || [];
      setInstallments(rows);

      if (requestedInstallmentNo && rows.some((r) => r.installmentNo === requestedInstallmentNo)) {
        setSelectedInstallmentNo(requestedInstallmentNo);
      } else {
        const firstUnpaid = rows.find((r) => r.status !== "PAID");
        setSelectedInstallmentNo(
          firstUnpaid?.installmentNo ?? rows[0]?.installmentNo ?? null
        );
      }
    } finally {
      setLoading(false);
    }
  }, [requestedContractId, requestedInstallmentNo]);

  useEffect(() => {
    void loadCheckoutTarget();
  }, [loadCheckoutTarget]);

  useDatabaseSync(loadCheckoutTarget);

  useEffect(() => {
    if (modalStep !== "qr_pending") return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [modalStep]);

  const activeInstallment =
    installments.find((r) => r.installmentNo === selectedInstallmentNo) ??
    installments.find((r) => r.status !== "PAID") ??
    null;

  const isAlreadyPaid = activeInstallment?.status === "PAID";
  const amountDue = activeInstallment?.amountDue ?? 0;
  const projectedBalanceAfter = contract
    ? Math.max(0, Number((contract.remainingBalance - (isAlreadyPaid ? 0 : amountDue)).toFixed(2)))
    : 0;

  function handleCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    if (!contract || !activeInstallment) return;
    if (activeInstallment.status === "PAID") {
      setErrorMsg(
        `Installment #${activeInstallment.installmentNo} has already been settled (OR ${activeInstallment.receiptNumber || "issued"}). Duplicate payment blocked.`
      );
      return;
    }
    setSecondsLeft(14 * 60 + 59);
    setModalStep("qr_pending");
  }

  async function handleConfirmSimulatedPayment() {
    if (!contract || !activeInstallment) return;
    setModalStep("verifying");
    setErrorMsg(null);

    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "INSTALLMENT_CHECKOUT",
          contractId: contract.contractId,
          installmentId: activeInstallment.installmentId,
          installmentNo: activeInstallment.installmentNo,
          paymentChannel: selectedMethodObj.channel,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        receipt?: OfficialReceiptRecord;
      };

      if (!res.ok || !json.ok || !json.receipt) {
        setErrorMsg(json.error || "Payment recording failed.");
        setModalStep("closed");
        return;
      }

      setIssuedReceipt(json.receipt);
      setModalStep("confirmed");
      emitDatabaseSync("payments");
      await loadCheckoutTarget();
    } catch {
      setErrorMsg("Network error while recording installment payment.");
      setModalStep("closed");
    }
  }

  function formatTimer(totalSeconds: number) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-[1160px] flex-1 px-6 py-[36px] md:px-10">
        <div className="h-[360px] animate-pulse rounded-[18px] bg-[#a0dbf3]/20" />
      </main>
    );
  }

  if (!contract || !activeInstallment) {
    return (
      <main className="mx-auto w-full max-w-[1160px] flex-1 px-6 py-[48px] text-center md:px-10">
        <div className="mx-auto max-w-[500px] rounded-[18px] border border-[#a0dbf3] bg-white p-8">
          <h1 className="font-serif text-[24px] font-semibold text-[#062f58]">
            No Payable Pre-Need Installment Found
          </h1>
          <Link
            href="/portal/pre-need"
            className="mt-5 inline-flex h-[42px] items-center justify-center rounded-[10px] bg-[#062f58] px-6 font-sans text-[14px] font-semibold text-white"
          >
            Back to Pre-Need Plan
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1160px] flex-1 px-6 py-[36px] md:px-10">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/portal/pre-need"
          className="font-sans text-[13.5px] font-medium text-[#0a5b91] hover:text-[#062f58] hover:underline"
        >
          ← Back to My Pre-Need Plan
        </Link>

        {/* Dynamic Installment Selector */}
        <div className="flex items-center gap-2 font-sans text-[13px]">
          <label htmlFor="checkout-inst-select" className="font-semibold text-[#062f58]">
            Selected Installment:
          </label>
          <select
            id="checkout-inst-select"
            value={activeInstallment.installmentNo}
            onChange={(e) => {
              setSelectedInstallmentNo(Number(e.target.value));
              setIssuedReceipt(null);
              setErrorMsg(null);
            }}
            className="h-[36px] rounded-[8px] border border-[#a0dbf3] bg-white px-2.5 font-mono text-[12.5px] font-semibold text-[#062f58]"
          >
            {installments.map((inst) => (
              <option key={inst.installmentId} value={inst.installmentNo}>
                #{inst.installmentNo} · Due {inst.dueDate} · ₱
                {inst.amountDue.toLocaleString("en-PH")} ({inst.status})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-[24px] lg:grid-cols-[1.42fr_1fr]">
        {/* Left: Payment Selection */}
        <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-[26px] shadow-[0_8px_24px_rgba(6,47,88,0.05)]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="font-serif text-[30px] font-semibold leading-[1.2] text-[#062f58]">
                Settle Payment Online
              </h1>
              <p className="mt-1 font-mono text-[13px] font-medium text-[#0a5b91]">
                {activeInstallment.label} (Due {activeInstallment.dueDate}) —
                Contract {contract.contractNumber}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#74d0ea] bg-[#a0dbf3]/20 px-3 py-1 font-sans text-[11.5px] font-semibold text-[#062f58]">
              <span
                aria-hidden="true"
                className="size-[7px] rounded-full bg-[#309a62]"
              />
              Simulated Gateway · MySQL Backed
            </span>
          </div>

          <form onSubmit={handleCheckout} className="mt-[22px] flex flex-col">
            <p className="font-sans text-[14px] font-semibold text-[#062f58]">
              Select payment method
            </p>

            <div
              role="radiogroup"
              aria-label="Payment method"
              className="mt-[12px] flex flex-col gap-[10px]"
            >
              {PAYMENT_METHODS.map((option) => {
                const selected = method === option.id;
                return (
                  <label
                    key={option.id}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-[12px] border px-[16px] py-[12px] transition-all ${
                      selected
                        ? "border-[#0a5b91] bg-[#a0dbf3]/16 ring-1 ring-[#74d0ea]"
                        : "border-[#a0dbf3]/70 bg-white hover:border-[#74d0ea]"
                    }`}
                  >
                    <div className="flex items-center gap-[12px]">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={option.id}
                        checked={selected}
                        onChange={() => setMethod(option.id)}
                        className="sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`inline-flex size-[18px] shrink-0 items-center justify-center rounded-full border-2 ${
                          selected ? "border-[#062f58]" : "border-[#94a3b8]"
                        }`}
                      >
                        {selected && (
                          <span className="size-[8px] rounded-full bg-[#062f58]" />
                        )}
                      </span>
                      <div className="leading-snug">
                        <p className="font-sans text-[14.5px] font-semibold text-[#062f58]">
                          {option.name}
                        </p>
                        <p className="font-sans text-[12.5px] text-[#475569]">
                          {option.subtitle}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 font-sans text-[11px] font-semibold ${
                        selected
                          ? "bg-[#062f58] text-white"
                          : "bg-[#a0dbf3]/25 text-[#0a5b91]"
                      }`}
                    >
                      {option.tag}
                    </span>
                  </label>
                );
              })}
            </div>

            {/* Simulated Receipt Notification Preferences */}
            <div className="mt-[18px] rounded-[12px] border border-[#a0dbf3]/70 bg-[#a0dbf3]/12 p-[15px]">
              <p className="font-sans text-[13.5px] font-semibold text-[#062f58]">
                Simulated digital receipt logging (MySQL Notification Outbox)
              </p>

              <div className="mt-[10px] flex flex-col gap-[10px]">
                <label className="flex cursor-pointer items-center gap-[10px] select-none">
                  <input
                    type="checkbox"
                    checked={smsReceipt}
                    onChange={(e) => setSmsReceipt(e.target.checked)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`inline-flex size-[17px] shrink-0 items-center justify-center rounded-[5px] border text-[11px] font-bold ${
                      smsReceipt
                        ? "border-[#309a62] bg-[#309a62] text-white"
                        : "border-[#94a3b8] bg-white text-transparent"
                    }`}
                  >
                    ✓
                  </span>
                  <span className="font-sans text-[13.5px] text-[#062f58]">
                    Log simulated SMS confirmation in Notification Center
                  </span>
                </label>

                <label className="flex cursor-pointer items-center gap-[10px] select-none">
                  <input
                    type="checkbox"
                    checked={emailReceipt}
                    onChange={(e) => setEmailReceipt(e.target.checked)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`inline-flex size-[17px] shrink-0 items-center justify-center rounded-[5px] border text-[11px] font-bold ${
                      emailReceipt
                        ? "border-[#309a62] bg-[#309a62] text-white"
                        : "border-[#94a3b8] bg-white text-transparent"
                    }`}
                  >
                    ✓
                  </span>
                  <span className="font-sans text-[13.5px] text-[#062f58]">
                    Log simulated Digital Official Receipt to{" "}
                    {contract.customerEmail}
                  </span>
                </label>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mt-4 rounded-[12px] border border-[#0a5b91] bg-[#a0dbf3]/25 p-3.5 font-sans text-[13.5px] font-medium text-[#062f58]"
              >
                {errorMsg}
              </div>
            )}

            {issuedReceipt && (
              <div
                role="status"
                className="mt-[16px] rounded-[12px] border border-[#309a62]/45 bg-[#309a62]/10 p-4 font-sans text-[13.5px] leading-[1.55] text-[#062f58]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-[#309a62]">
                    ✓ Payment Recorded in MySQL · OR{" "}
                    {issuedReceipt.receiptNumber}
                  </p>
                  <button
                    type="button"
                    onClick={() => setPrintModalReceipt(issuedReceipt)}
                    className="cursor-pointer font-sans text-[12.5px] font-semibold text-[#0a5b91] underline hover:text-[#062f58]"
                  >
                    Open Printable 80mm Official Receipt
                  </button>
                </div>
                <p className="mt-1 text-[#062f58]">
                  Settled{" "}
                  <strong>
                    ₱
                    {issuedReceipt.amount.toLocaleString("en-PH", {
                      minimumFractionDigits: 2,
                    })}
                  </strong>{" "}
                  via <strong>{issuedReceipt.paymentChannel}</strong>. Updated
                  remaining balance:{" "}
                  <strong>
                    ₱
                    {(issuedReceipt.balanceAfter ?? 0).toLocaleString("en-PH", {
                      minimumFractionDigits: 2,
                    })}
                  </strong>
                  .
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={isAlreadyPaid}
              className="mt-[18px] inline-flex h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#062f58] px-5 font-sans text-[15px] font-semibold text-white transition-colors hover:bg-[#0a5b91] disabled:cursor-not-allowed disabled:bg-[#0a5b91]/45"
            >
              {isAlreadyPaid
                ? `Installment #${activeInstallment.installmentNo} Already Paid (${activeInstallment.receiptNumber || "Settled"})`
                : `Proceed to Checkout — ₱${amountDue.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`}
            </button>
          </form>
        </section>

        {/* Right: Dynamic Order & Receipt Preview */}
        <aside className="overflow-hidden rounded-[18px] border border-[#a0dbf3]/80 bg-white shadow-[0_8px_24px_rgba(6,47,88,0.05)]">
          <div className="relative h-[112px] w-full">
            <Image
              src="/images/gallery-candles.png"
              alt="EternaCare Mati City remembrance tribute"
              fill
              loading="eager"
              sizes="(max-width: 1024px) 100vw, 436px"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#062f58]/90 via-[#062f58]/50 to-[#062f58]/25"
            />
            <div className="absolute bottom-3 left-[24px] right-[24px] flex items-end justify-between gap-2">
              <div>
                <p className="font-sans text-[11px] font-semibold tracking-[0.06em] text-[#74d0ea]">
                  {isAlreadyPaid
                    ? "INSTALLMENT SETTLED"
                    : "TRANSPARENT BILLING SUMMARY"}
                </p>
                <h2 className="font-serif text-[20px] font-semibold text-white">
                  Order &amp; Receipt Preview
                </h2>
              </div>
              {isAlreadyPaid && (
                <span className="rounded-full bg-[#309a62] px-2.5 py-0.5 font-sans text-[11px] font-semibold text-white">
                  PAID
                </span>
              )}
            </div>
          </div>

          <div className="p-[24px]">
            <div className="flex flex-col gap-[12px] font-sans text-[14px]">
              <div className="flex justify-between gap-2">
                <span className="text-[#475569]">Payee</span>
                <span className="text-right font-semibold text-[#062f58]">
                  MCC Funeral Corporation – Mati City
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#475569]">Account Holder</span>
                <span className="text-right font-semibold text-[#062f58]">
                  {contract.customerName}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#475569]">Contract</span>
                <span className="font-mono font-semibold text-[#062f58]">
                  {contract.contractNumber}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#475569]">
                  Installment #{activeInstallment.installmentNo}
                </span>
                <span className="font-semibold text-[#062f58]">
                  Due {activeInstallment.dueDate}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#475569]">Selected Channel</span>
                <span className="font-semibold text-[#0a5b91]">
                  {activeInstallment.paymentChannel || selectedMethodObj.name}
                </span>
              </div>
            </div>

            <div className="my-[16px] h-px w-full bg-[#a0dbf3]/60" />

            <div className="flex items-baseline justify-between gap-2">
              <span className="font-sans text-[15px] font-semibold text-[#062f58]">
                {isAlreadyPaid ? "Amount settled" : "Itemized payment"}
              </span>
              <span className="font-serif text-[28px] font-semibold text-[#062f58]">
                ₱
                {amountDue.toLocaleString("en-PH", {
                  minimumFractionDigits: 2,
                })}
              </span>
            </div>

            <div className="mt-[14px] flex flex-col gap-[10px] font-sans text-[13.5px]">
              <div className="flex justify-between gap-2">
                <span className="text-[#475569]">
                  {isAlreadyPaid
                    ? "Current contract balance"
                    : "Projected balance after payment"}
                </span>
                <span className="font-semibold text-[#309a62]">
                  ₱
                  {(isAlreadyPaid
                    ? contract.remainingBalance
                    : projectedBalanceAfter
                  ).toLocaleString("en-PH", { minimumFractionDigits: 2 })}
                </span>
              </div>

              {activeInstallment.receiptNumber && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#475569]">Official Receipt</span>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch(
                        `/api/receipts/${encodeURIComponent(activeInstallment.receiptNumber!)}`,
                        { cache: "no-store" }
                      );
                      if (res.ok) {
                        const j = (await res.json()) as {
                          receipt: OfficialReceiptRecord;
                        };
                        setPrintModalReceipt(j.receipt);
                      }
                    }}
                    className="cursor-pointer rounded-full border border-[#309a62] bg-[#309a62]/15 px-[10px] py-[2px] font-mono text-[12px] font-semibold text-[#309a62] hover:underline"
                  >
                    Print {activeInstallment.receiptNumber}
                  </button>
                </div>
              )}
            </div>

            <div className="mt-[18px] rounded-[12px] border border-[#a0dbf3]/70 bg-[#a0dbf3]/16 px-[14px] py-[12px] font-sans text-[12.5px] leading-[1.55] text-[#062f58]">
              Prefer paying in person? Visit our Menzi, Mati City cashier
              counter (ACT-03) for instant 80mm printed receipts.
            </div>
          </div>
        </aside>
      </div>

      {/* Partial Demo QR & MySQL Transactional Approval Modal */}
      {modalStep !== "closed" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#062f58]/60 p-4 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget && modalStep !== "verifying") {
              setModalStep("closed");
            }
          }}
        >
          <div className="w-full max-w-[500px] overflow-hidden rounded-[20px] border border-[#74d0ea]/70 bg-white shadow-[0_24px_60px_rgba(6,47,88,0.32)]">
            <div className="flex items-center justify-between bg-[#062f58] px-[22px] py-[16px] text-white">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#0a5b91] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#74d0ea]">
                    ACID MYSQL TX
                  </span>
                  <span className="font-mono text-[11px] text-[#a0dbf3]">
                    SIMULATED SANDBOX
                  </span>
                </div>
                <h2
                  id="checkout-modal-title"
                  className="mt-1 font-serif text-[20px] font-semibold leading-snug text-white"
                >
                  {modalStep === "confirmed"
                    ? "Payment Recorded & Official Receipt Issued"
                    : modalStep === "verifying"
                      ? "Posting MySQL Payment Transaction..."
                      : "Partial Demo QR Checkout"}
                </h2>
              </div>
              {modalStep !== "verifying" && (
                <button
                  type="button"
                  onClick={() => setModalStep("closed")}
                  aria-label="Close checkout dialog"
                  className="inline-flex size-[32px] cursor-pointer items-center justify-center rounded-full border border-[#74d0ea]/40 text-white hover:bg-[#0a5b91]"
                >
                  ✕
                </button>
              )}
            </div>

            {modalStep === "qr_pending" && (
              <div className="p-[22px]">
                <div className="flex items-center justify-between rounded-[12px] border border-[#a0dbf3]/80 bg-[#a0dbf3]/14 px-4 py-2.5">
                  <div>
                    <p className="font-sans text-[11.5px] font-medium text-[#475569]">
                      {activeInstallment.label} · {selectedMethodObj.name}
                    </p>
                    <p className="font-serif text-[22px] font-semibold leading-tight text-[#062f58]">
                      ₱
                      {amountDue.toLocaleString("en-PH", {
                        minimumFractionDigits: 2,
                      })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-sans text-[11px] font-medium text-[#475569]">
                      Session Valid
                    </p>
                    <p className="font-mono text-[14px] font-semibold text-[#0a5b91]">
                      {formatTimer(secondsLeft)}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-col items-center">
                  <PartialDemoQrCode
                    channelBadge={selectedMethodObj.shortBadge}
                  />
                  <p className="mt-3 font-sans text-[12px] font-semibold text-[#0a5b91]">
                    Demo Partial QR · Non-Transactional Visual
                  </p>
                </div>

                <div className="mt-4 rounded-[12px] border border-[#a0dbf3]/80 bg-[#a0dbf3]/14 px-3.5 py-2.5 font-sans text-[12px] leading-[1.5] text-[#062f58]">
                  This partial QR does not charge a real bank account. Clicking{" "}
                  <strong>Simulate Payment Approval</strong> executes a real
                  MySQL ACID transaction creating the payment, issuing an
                  Official Receipt, and updating ACT-03 Finance &amp; Pre-Need
                  schedules.
                </div>

                <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="button"
                    onClick={handleConfirmSimulatedPayment}
                    className="inline-flex h-[44px] flex-1 cursor-pointer items-center justify-center rounded-[10px] bg-[#309a62] px-4 font-sans text-[14px] font-semibold text-white transition-colors hover:bg-[#062f58]"
                  >
                    Simulate Payment Approval
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalStep("closed")}
                    className="inline-flex h-[44px] cursor-pointer items-center justify-center rounded-[10px] border border-[#a0dbf3] bg-white px-4 font-sans text-[13.5px] font-semibold text-[#062f58]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {modalStep === "verifying" && (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <div className="size-10 animate-spin rounded-full border-4 border-[#a0dbf3] border-t-[#062f58]" />
                <p className="mt-4 font-sans text-[14.5px] font-semibold text-[#062f58]">
                  Recording payment &amp; generating Official Receipt in MySQL...
                </p>
              </div>
            )}

            {modalStep === "confirmed" && issuedReceipt && (
              <div className="p-[22px]">
                <div className="rounded-[12px] border border-[#309a62]/45 bg-[#309a62]/10 p-4 font-sans text-[13.5px] text-[#062f58]">
                  <p className="font-semibold text-[#309a62]">
                    ✓ Official Receipt {issuedReceipt.receiptNumber} Issued
                  </p>
                  <p className="mt-1">
                    Particulars: <strong>{issuedReceipt.particulars}</strong>
                  </p>
                  <p className="mt-0.5">
                    Remaining Contract Balance:{" "}
                    <strong>
                      ₱
                      {(issuedReceipt.balanceAfter ?? 0).toLocaleString(
                        "en-PH",
                        { minimumFractionDigits: 2 }
                      )}
                    </strong>
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setModalStep("closed");
                      setPrintModalReceipt(issuedReceipt);
                    }}
                    className="inline-flex h-[42px] flex-1 cursor-pointer items-center justify-center rounded-[10px] bg-[#062f58] px-4 font-sans text-[13.5px] font-semibold text-white hover:bg-[#0a5b91]"
                  >
                    Print 80mm Official Receipt
                  </button>
                  <Link
                    href="/portal/pre-need"
                    className="inline-flex h-[42px] items-center justify-center rounded-[10px] border border-[#a0dbf3] px-4 font-sans text-[13.5px] font-semibold text-[#062f58]"
                  >
                    View Schedule
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <PrintableReceiptModal
        receipt={printModalReceipt}
        onClose={() => setPrintModalReceipt(null)}
      />
    </main>
  );
}
