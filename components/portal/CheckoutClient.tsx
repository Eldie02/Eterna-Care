"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";

type PaymentMethodId = "qrph" | "gcash" | "maya" | "card";
type ModalStep = "closed" | "qr_pending" | "verifying" | "confirmed";

const PAYMENT_METHODS: readonly {
  id: PaymentMethodId;
  name: string;
  shortBadge: string;
  subtitle: string;
  tag: string;
}[] = [
  {
    id: "qrph",
    name: "QR Ph",
    shortBadge: "QR Ph",
    subtitle: "Scan partial demo QR with any Philippine bank or e-wallet app",
    tag: "Recommended",
  },
  {
    id: "gcash",
    name: "GCash",
    shortBadge: "GCash",
    subtitle: "Instant e-wallet confirmation via PayMongo QR",
    tag: "Most used",
  },
  {
    id: "maya",
    name: "Maya",
    shortBadge: "Maya",
    subtitle: "Wallet QR or Maya card checkout",
    tag: "Instant",
  },
  {
    id: "card",
    name: "Credit / Debit Card",
    shortBadge: "PayMongo",
    subtitle: "Visa / Mastercard 3DS sandbox checkout",
    tag: "3DS Secured",
  },
];

/**
 * Deterministic partial/decorative QR module coordinates on a 21x21 grid.
 * Intentionally incomplete (missing timing/format stripes & lower-right data block)
 * so it serves strictly as a non-scannable prototype visual for academic demos.
 */
const PARTIAL_QR_MODULES: readonly [number, number][] = [
  // Upper-middle band
  [8, 0], [10, 0], [12, 0],
  [9, 1], [11, 1],
  [8, 2], [9, 2], [12, 2],
  [10, 3], [11, 3],
  [8, 4], [12, 4],
  [9, 5], [10, 5], [11, 5],
  // Left-middle band
  [0, 8], [2, 8], [4, 8], [5, 8],
  [1, 9], [3, 9], [6, 9],
  [0, 10], [2, 10], [4, 10],
  [1, 11], [5, 11],
  [0, 12], [3, 12], [4, 12], [6, 12],
  // Right-middle band
  [15, 8], [17, 8], [19, 8], [20, 8],
  [16, 9], [18, 9], [20, 9],
  [15, 10], [17, 10], [19, 10],
  [16, 11], [18, 11],
  [15, 12], [19, 12], [20, 12],
  // Bottom-middle partial band (intentionally sparse)
  [8, 15], [10, 15], [12, 15],
  [9, 16], [11, 16],
  [8, 17], [12, 17],
  [10, 18], [11, 18],
  [8, 19], [9, 19],
  [10, 20], [12, 20],
];

/** Faint ghost modules in the bottom-right quadrant to visually signal a partial/demo QR. */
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
      {/* Outer framing card with corner scan brackets */}
      <div className="relative rounded-[16px] border border-[#a0dbf3] bg-white p-[14px] shadow-[0_8px_24px_rgba(6,47,88,0.08)]">
        {/* Decorative corner viewfinder ticks */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-1 -left-1 h-4 w-4 rounded-tl-[6px] border-t-[2.5px] border-l-[2.5px] border-[#0a5b91]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-1 -right-1 h-4 w-4 rounded-tr-[6px] border-t-[2.5px] border-r-[2.5px] border-[#0a5b91]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-1 -left-1 h-4 w-4 rounded-bl-[6px] border-b-[2.5px] border-l-[2.5px] border-[#0a5b91]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-1 -bottom-1 h-4 w-4 rounded-br-[6px] border-r-[2.5px] border-b-[2.5px] border-[#74d0ea]"
        />

        <svg
          role="img"
          aria-label={`Non-functional partial demo QR code for ${channelBadge}`}
          width="200"
          height="200"
          viewBox="0 0 200 200"
          className="block rounded-[8px] bg-white"
        >
          {/* White quiet zone */}
          <rect x="0" y="0" width="200" height="200" rx="8" fill="#FFFFFF" />

          {/* Top-Left Finder Pattern */}
          <g transform={`translate(${pad}, ${pad})`}>
            <rect x="0" y="0" width={cell * 7} height={cell * 7} rx="4" fill="#062F58" />
            <rect x={cell} y={cell} width={cell * 5} height={cell * 5} rx="2" fill="#FFFFFF" />
            <rect x={cell * 2} y={cell * 2} width={cell * 3} height={cell * 3} rx="1.5" fill="#0A5B91" />
          </g>

          {/* Top-Right Finder Pattern */}
          <g transform={`translate(${pad + cell * 14}, ${pad})`}>
            <rect x="0" y="0" width={cell * 7} height={cell * 7} rx="4" fill="#062F58" />
            <rect x={cell} y={cell} width={cell * 5} height={cell * 5} rx="2" fill="#FFFFFF" />
            <rect x={cell * 2} y={cell * 2} width={cell * 3} height={cell * 3} rx="1.5" fill="#0A5B91" />
          </g>

          {/* Bottom-Left Finder Pattern */}
          <g transform={`translate(${pad}, ${pad + cell * 14})`}>
            <rect x="0" y="0" width={cell * 7} height={cell * 7} rx="4" fill="#062F58" />
            <rect x={cell} y={cell} width={cell * 5} height={cell * 5} rx="2" fill="#FFFFFF" />
            <rect x={cell * 2} y={cell * 2} width={cell * 3} height={cell * 3} rx="1.5" fill="#0A5B91" />
          </g>

          {/* Partial decorative modules (non-scannable) */}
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

          {/* Intentionally faded partial quadrant to visually communicate demo-only status */}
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

          {/* Diagonal subtle cut-line across the faded demo quadrant */}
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

          {/* Center Brand & Channel Badge */}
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
  const [method, setMethod] = useState<PaymentMethodId>("qrph");
  const [smsReceipt, setSmsReceipt] = useState(true);
  const [emailReceipt, setEmailReceipt] = useState(true);
  const [modalStep, setModalStep] = useState<ModalStep>("closed");
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [confirmedMethodName, setConfirmedMethodName] = useState("QR Ph");
  const [secondsLeft, setSecondsLeft] = useState(14 * 60 + 59);
  const verifyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selectedMethodObj =
    PAYMENT_METHODS.find((m) => m.id === method) ?? PAYMENT_METHODS[0];

  // Live countdown while QR modal is pending
  useEffect(() => {
    if (modalStep !== "qr_pending") return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [modalStep]);

  // Escape key dismissal
  useEffect(() => {
    if (modalStep === "closed" || modalStep === "verifying") return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setModalStep("closed");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalStep]);

  // Cleanup verification timeout on unmount
  useEffect(() => {
    return () => {
      if (verifyTimerRef.current) clearTimeout(verifyTimerRef.current);
    };
  }, []);

  function handleCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSecondsLeft(14 * 60 + 59);
    setModalStep("qr_pending");
  }

  function handleSimulateApproval() {
    setModalStep("verifying");
    if (verifyTimerRef.current) clearTimeout(verifyTimerRef.current);
    verifyTimerRef.current = setTimeout(() => {
      setConfirmedMethodName(selectedMethodObj.name);
      setPaymentConfirmed(true);
      setModalStep("confirmed");
    }, 800);
  }

  function formatTimer(totalSeconds: number) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  const webhookPayload = JSON.stringify(
    {
      event: "checkout_session.payment.paid",
      status: "paid",
      receipt_no: "EC-OR-2026-10482",
      paymongo_ref: "pay_pm_2026_8821_12",
      contract_no: "IC-PN-2026-8821",
      channel: confirmedMethodName,
      amount_php: 3500.0,
      remaining_balance_php: 55000.0,
      sms_dispatched: smsReceipt,
      email_pdf_sent: emailReceipt,
      xero_ledger_synced: true,
    },
    null,
    2
  );

  return (
    <main className="mx-auto w-full max-w-[1160px] flex-1 px-6 py-[36px] md:px-10">
      <div className="mb-5">
        <Link
          href="/portal/pre-need"
          className="font-sans text-[13.5px] font-medium text-[#0a5b91] hover:text-[#062f58] hover:underline"
        >
          ← Back to My Pre-Need Plan
        </Link>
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
                Installment #12 — Contract IC-PN-2026-8821
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#74d0ea] bg-[#a0dbf3]/20 px-3 py-1 font-sans text-[11.5px] font-semibold text-[#062f58]">
              <span
                aria-hidden="true"
                className="size-[7px] rounded-full bg-[#309a62]"
              />
              PayMongo Sandbox Ready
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

            {/* Receipt Delivery */}
            <div className="mt-[18px] rounded-[12px] border border-[#a0dbf3]/70 bg-[#a0dbf3]/12 p-[15px]">
              <p className="font-sans text-[13.5px] font-semibold text-[#062f58]">
                Receipt delivery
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
                    className={`inline-flex size-[17px] shrink-0 items-center justify-center rounded-[5px] border ${
                      smsReceipt
                        ? "border-[#309a62] bg-[#309a62] text-white"
                        : "border-[#94a3b8] bg-white text-transparent"
                    }`}
                  >
                    <svg
                      width="11"
                      height="11"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  </span>
                  <span className="font-sans text-[13.5px] text-[#062f58]">
                    SMS confirmation to +63 917 ••• ••42 (Semaphore)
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
                    className={`inline-flex size-[17px] shrink-0 items-center justify-center rounded-[5px] border ${
                      emailReceipt
                        ? "border-[#309a62] bg-[#309a62] text-white"
                        : "border-[#94a3b8] bg-white text-transparent"
                    }`}
                  >
                    <svg
                      width="11"
                      height="11"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  </span>
                  <span className="font-sans text-[13.5px] text-[#062f58]">
                    PDF Official Receipt to maria.santos@example.com (SendGrid)
                  </span>
                </label>
              </div>
            </div>

            {paymentConfirmed && (
              <div
                role="status"
                className="mt-[16px] rounded-[12px] border border-[#309a62]/45 bg-[#309a62]/10 p-4 font-sans text-[13.5px] leading-[1.55] text-[#062f58]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-2 font-semibold text-[#309a62]">
                    <svg
                      aria-hidden="true"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <path d="m9 11 3 3L22 4" />
                    </svg>
                    Payment Confirmed · OR EC-OR-2026-10482 Issued
                  </p>
                  <button
                    type="button"
                    onClick={() => setModalStep("confirmed")}
                    className="cursor-pointer font-sans text-[12.5px] font-semibold text-[#0a5b91] underline hover:text-[#062f58]"
                  >
                    View Official Receipt &amp; JSON Response
                  </button>
                </div>
                <p className="mt-1 text-[#062f58]">
                  Settled <strong>₱3,500.00</strong> via{" "}
                  <strong>{confirmedMethodName}</strong>. Updated remaining
                  balance is <strong>₱55,000.00</strong> (synced to Xero ledger).
                </p>
              </div>
            )}

            <button
              type="submit"
              className="mt-[18px] inline-flex h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#062f58] px-5 font-sans text-[15px] font-semibold text-white transition-colors hover:bg-[#0a5b91] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0a5b91]"
            >
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect width="5" height="5" x="3" y="3" rx="1" />
                <rect width="5" height="5" x="16" y="3" rx="1" />
                <rect width="5" height="5" x="3" y="16" rx="1" />
                <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
                <path d="M21 21v.01" />
                <path d="M12 7v3a2 2 0 0 1-2 2H7" />
                <path d="M3 12h.01" />
                <path d="M12 3h.01" />
                <path d="M12 16v.01" />
                <path d="M16 12h1" />
                <path d="M21 12v.01" />
                <path d="M12 21v-1" />
              </svg>
              {paymentConfirmed
                ? "Open Partial QR Checkout Again — ₱3,500.00"
                : "Proceed to Secure PayMongo Checkout — ₱3,500.00"}
            </button>

            <div className="mt-[14px] flex items-start gap-[10px] font-sans text-[12.5px] leading-[1.5] text-[#475569]">
              <svg
                aria-hidden="true"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#309a62"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="mt-0.5 shrink-0"
              >
                <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <p>
                Clicking Proceed opens EternaCare&apos;s non-transactional
                partial QR demo modal so you can preview the full PayMongo
                HMAC-SHA256 confirmation and Official Receipt response safely.
              </p>
            </div>
          </form>
        </section>

        {/* Right: Order & Receipt Preview */}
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
                  {paymentConfirmed
                    ? "OFFICIAL RECEIPT ISSUED"
                    : "TRANSPARENT BILLING SUMMARY"}
                </p>
                <h2 className="font-serif text-[20px] font-semibold text-white">
                  Order &amp; Receipt Preview
                </h2>
              </div>
              {paymentConfirmed && (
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
                <span className="text-[#475569]">Contract</span>
                <span className="font-mono font-semibold text-[#062f58]">
                  IC-PN-2026-8821
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#475569]">Installment #12</span>
                <span className="font-semibold text-[#062f58]">₱3,500.00</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#475569]">Selected Channel</span>
                <span className="font-semibold text-[#0a5b91]">
                  {paymentConfirmed
                    ? confirmedMethodName
                    : selectedMethodObj.name}
                </span>
              </div>
            </div>

            <div className="my-[16px] h-px w-full bg-[#a0dbf3]/60" />

            <div className="flex items-baseline justify-between gap-2">
              <span className="font-sans text-[15px] font-semibold text-[#062f58]">
                {paymentConfirmed ? "Amount settled" : "Itemized payment"}
              </span>
              <span className="font-serif text-[28px] font-semibold text-[#062f58]">
                ₱3,500.00
              </span>
            </div>

            <div className="mt-[14px] flex flex-col gap-[10px] font-sans text-[13.5px]">
              <div className="flex justify-between gap-2">
                <span className="text-[#475569]">
                  {paymentConfirmed
                    ? "Updated remaining balance"
                    : "Balance after payment"}
                </span>
                <span className="font-semibold text-[#309a62]">₱55,000.00</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#475569]">
                  {paymentConfirmed
                    ? "Official Receipt"
                    : "Official Receipt preview"}
                </span>
                <span
                  className={`rounded-full border px-[10px] py-[2px] font-mono text-[12px] font-semibold ${
                    paymentConfirmed
                      ? "border-[#309a62] bg-[#309a62]/15 text-[#309a62]"
                      : "border-[#74d0ea] bg-[#a0dbf3]/25 text-[#062f58]"
                  }`}
                >
                  {paymentConfirmed
                    ? "PAID · EC-OR-2026-10482"
                    : "EC-OR-2026-10482"}
                </span>
              </div>
            </div>

            <div className="mt-[18px] rounded-[12px] border border-[#a0dbf3]/70 bg-[#a0dbf3]/16 px-[14px] py-[12px] font-sans text-[12.5px] leading-[1.55] text-[#062f58]">
              Prefer paying in person? Visit our Menzi, Mati City cashier
              counter for instant 80mm printed receipts.
            </div>
          </div>
        </aside>
      </div>

      {/* PayMongo Partial Demo QR & Confirmation Modal */}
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
            {/* Modal Header */}
            <div className="flex items-center justify-between bg-[#062f58] px-[22px] py-[16px] text-white">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#0a5b91] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#74d0ea]">
                    TLS 1.3 · PCI-DSS
                  </span>
                  <span className="font-mono text-[11px] text-[#a0dbf3]">
                    SANDBOX DEMO
                  </span>
                </div>
                <h2
                  id="checkout-modal-title"
                  className="mt-1 font-serif text-[20px] font-semibold leading-snug text-white"
                >
                  {modalStep === "confirmed"
                    ? "Payment Confirmed & Receipt Issued"
                    : modalStep === "verifying"
                      ? "Verifying Payment Webhook..."
                      : "PayMongo Partial QR Checkout"}
                </h2>
              </div>
              {modalStep !== "verifying" && (
                <button
                  type="button"
                  onClick={() => setModalStep("closed")}
                  aria-label="Close checkout dialog"
                  className="inline-flex size-[32px] cursor-pointer items-center justify-center rounded-full border border-[#74d0ea]/40 text-white transition-colors hover:bg-[#0a5b91]"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </svg>
                </button>
              )}
            </div>

            {/* Stage 1: Partial Dummy QR Pending */}
            {modalStep === "qr_pending" && (
              <div className="p-[22px]">
                <div className="flex items-center justify-between rounded-[12px] border border-[#a0dbf3]/80 bg-[#a0dbf3]/14 px-4 py-2.5">
                  <div>
                    <p className="font-sans text-[11.5px] font-medium text-[#475569]">
                      Amount Due · {selectedMethodObj.name}
                    </p>
                    <p className="font-serif text-[22px] font-semibold leading-tight text-[#062f58]">
                      ₱3,500.00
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
                    Demo Partial QR · Non-Transactional Prototype
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#475569]">
                    Session: cs_test_ec_10482_mati · MCC Funeral Corp.
                  </p>
                </div>

                <div className="mt-4 rounded-[12px] border border-[#a0dbf3]/80 bg-[#a0dbf3]/14 px-3.5 py-2.5 font-sans text-[12px] leading-[1.5] text-[#062f58]">
                  This partial QR visual does not initiate a real bank transfer.
                  Click{" "}
                  <strong>Simulate Payment Approval</strong> below to receive
                  the full PayMongo webhook confirmation and Official Receipt.
                </div>

                <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="button"
                    onClick={handleSimulateApproval}
                    className="inline-flex h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#309a62] px-4 font-sans text-[14px] font-semibold text-white transition-colors hover:bg-[#062f58] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#309a62]"
                  >
                    <svg
                      aria-hidden="true"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                    Simulate Payment Approval
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalStep("closed")}
                    className="inline-flex h-[44px] cursor-pointer items-center justify-center rounded-[10px] border border-[#a0dbf3] bg-white px-4 font-sans text-[13.5px] font-semibold text-[#062f58] transition-colors hover:bg-[#a0dbf3]/20"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Stage 2: Verifying Webhook */}
            {modalStep === "verifying" && (
              <div className="flex flex-col items-center px-[24px] py-[36px] text-center">
                <div className="relative flex size-[56px] items-center justify-center">
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 animate-spin rounded-full border-[3px] border-[#a0dbf3] border-t-[#0a5b91]"
                  />
                  <span
                    aria-hidden="true"
                    className="size-[12px] rounded-full bg-[#309a62]"
                  />
                </div>
                <p className="mt-4 font-serif text-[19px] font-semibold text-[#062f58]">
                  Verifying PayMongo HMAC-SHA256 Webhook...
                </p>
                <p className="mt-1 font-sans text-[13px] text-[#475569]">
                  Reconciling Installment #12 and issuing Official Receipt{" "}
                  <span className="font-mono font-semibold text-[#0a5b91]">
                    EC-OR-2026-10482
                  </span>
                </p>
                <div className="mt-5 flex w-full max-w-[340px] flex-col gap-2 text-left font-sans text-[12px] text-[#062f58]">
                  <div className="flex items-center gap-2 rounded-[8px] bg-[#a0dbf3]/16 px-3 py-1.5">
                    <span className="size-[7px] rounded-full bg-[#309a62]" />
                    Validating session cs_test_ec_10482_mati
                  </div>
                  <div className="flex items-center gap-2 rounded-[8px] bg-[#a0dbf3]/16 px-3 py-1.5">
                    <span className="size-[7px] rounded-full bg-[#0a5b91]" />
                    Updating MySQL payment_records &amp; Xero ledger
                  </div>
                </div>
              </div>
            )}

            {/* Stage 3: Confirmed & Official Receipt Response */}
            {modalStep === "confirmed" && (
              <div className="p-[22px]">
                <div className="flex items-center gap-3 rounded-[14px] border border-[#309a62]/40 bg-[#309a62]/10 p-3.5">
                  <span className="inline-flex size-[40px] shrink-0 items-center justify-center rounded-full bg-[#309a62] text-white">
                    <svg
                      aria-hidden="true"
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  </span>
                  <div>
                    <p className="font-sans text-[14px] font-semibold text-[#062f58]">
                      Installment #12 Settled Successfully
                    </p>
                    <p className="font-sans text-[12.5px] text-[#475569]">
                      Official Receipt{" "}
                      <span className="font-mono font-semibold text-[#309a62]">
                        EC-OR-2026-10482
                      </span>{" "}
                      issued for Contract IC-PN-2026-8821
                    </p>
                  </div>
                </div>

                {/* Structured Payment Details */}
                <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-[12px] border border-[#a0dbf3]/80 bg-white p-3.5 font-sans text-[13px]">
                  <div>
                    <p className="text-[11px] text-[#475569]">Amount Paid</p>
                    <p className="font-semibold text-[#062f58]">₱3,500.00</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#475569]">Payment Channel</p>
                    <p className="font-semibold text-[#0a5b91]">
                      {confirmedMethodName}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#475569]">
                      Updated Balance
                    </p>
                    <p className="font-semibold text-[#309a62]">₱55,000.00</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#475569]">PayMongo Ref</p>
                    <p className="font-mono text-[12px] font-semibold text-[#062f58]">
                      pay_pm_2026_8821_12
                    </p>
                  </div>
                </div>

                {/* Integration Sync Status Pills */}
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#309a62]/45 bg-[#309a62]/10 px-2.5 py-1 font-sans text-[11.5px] font-semibold text-[#062f58]">
                    <span
                      aria-hidden="true"
                      className="size-[7px] rounded-full bg-[#309a62]"
                    />
                    {smsReceipt ? "Semaphore SMS Queued" : "SMS Opted Out"}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#309a62]/45 bg-[#309a62]/10 px-2.5 py-1 font-sans text-[11.5px] font-semibold text-[#062f58]">
                    <span
                      aria-hidden="true"
                      className="size-[7px] rounded-full bg-[#309a62]"
                    />
                    {emailReceipt
                      ? "SendGrid PDF Sent"
                      : "Email Receipt Opted Out"}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0a5b91]/30 bg-[#a0dbf3]/25 px-2.5 py-1 font-sans text-[11.5px] font-semibold text-[#062f58]">
                    <span
                      aria-hidden="true"
                      className="size-[7px] rounded-full bg-[#0a5b91]"
                    />
                    Xero Ledger Synced
                  </span>
                </div>

                {/* Compact Simulated JSON Webhook Response */}
                <div className="mt-3.5 overflow-hidden rounded-[10px] border border-[#0a5b91]/30 bg-[#062f58]">
                  <div className="flex items-center justify-between border-b border-[#0a5b91]/50 px-3 py-1.5 font-mono text-[10.5px] text-[#a0dbf3]">
                    <span>PAYMONGO WEBHOOK RESPONSE</span>
                    <span className="rounded-full bg-[#74d0ea]/20 px-2 py-0.5 font-semibold text-[#74d0ea]">
                      200 OK
                    </span>
                  </div>
                  <pre className="max-h-[126px] overflow-auto p-3 font-mono text-[11px] leading-[1.45] text-[#a0dbf3]">
                    {webhookPayload}
                  </pre>
                </div>

                <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                  <Link
                    href="/portal/pre-need"
                    className="inline-flex h-[42px] flex-1 items-center justify-center rounded-[10px] bg-[#062f58] px-4 font-sans text-[13.5px] font-semibold text-white transition-colors hover:bg-[#0a5b91]"
                  >
                    View My Pre-Need Plan →
                  </Link>
                  <button
                    type="button"
                    onClick={() => setModalStep("closed")}
                    className="inline-flex h-[42px] cursor-pointer items-center justify-center rounded-[10px] border border-[#a0dbf3] bg-white px-4 font-sans text-[13.5px] font-semibold text-[#062f58] transition-colors hover:bg-[#a0dbf3]/20"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
