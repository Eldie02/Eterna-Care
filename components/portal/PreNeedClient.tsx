"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { PRE_NEED_INSTALLMENTS, type InstallmentRow } from "@/lib/portal-data";

const PAGE_SIZE = 14;

export function PreNeedClient() {
  const [page, setPage] = useState(1);
  const [remindersEnabled, setRemindersEnabled] = useState(true);
  const [previewReceipt, setPreviewReceipt] = useState<InstallmentRow | null>(
    null
  );
  const [agreementOpen, setAgreementOpen] = useState(false);

  const totalPages = Math.ceil(PRE_NEED_INSTALLMENTS.length / PAGE_SIZE);
  const startIdx = (page - 1) * PAGE_SIZE;
  const visibleRows = PRE_NEED_INSTALLMENTS.slice(
    startIdx,
    startIdx + PAGE_SIZE
  );
  const endIdx = Math.min(startIdx + PAGE_SIZE, PRE_NEED_INSTALLMENTS.length);

  return (
    <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-[28px] md:px-10">
      {/* R.A. 9829 Administrative Record Notice */}
      <div className="rounded-[12px] border border-[#74d0ea] bg-[#a0dbf3]/25 px-[18px] py-[11px] font-sans text-[13.5px] leading-[1.5] text-[#062f58]">
        <strong className="font-semibold">
          R.A. 9829 Administrative Record Notice:
        </strong>{" "}
        This portal displays your service agreement record linked to your
        Insurance Commission–authorized pre-need provider.
      </div>

      {/* Plan Overview Card */}
      <section className="mt-[16px] rounded-[18px] border border-[#a0dbf3]/80 bg-white p-[26px] shadow-[0_8px_24px_rgba(6,47,88,0.05)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative hidden h-[56px] w-[76px] shrink-0 overflow-hidden rounded-[10px] border border-[#a0dbf3]/70 sm:block">
              <Image
                src="/images/gallery-flowers.png"
                alt="Heritage Advance Plan floral emblem"
                fill
                loading="eager"
                sizes="76px"
                className="object-cover"
              />
            </div>
            <div>
              <h1 className="font-serif text-[26px] font-semibold leading-[1.2] text-[#062f58] sm:text-[30px]">
                36-Month Heritage Advance Plan
              </h1>
              <p className="mt-1 font-mono text-[13px] font-medium text-[#0a5b91]">
                Contract IC-PN-2026-8821
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#309a62]/15 px-[12px] py-[4px] font-sans text-[12px] font-bold tracking-[0.04em] text-[#309a62]">
            <span
              aria-hidden="true"
              className="inline-block size-[7px] rounded-full bg-[#309a62]"
            />
            ACTIVE
          </span>
        </div>

        {/* Stats + Actions */}
        <div className="mt-[22px] flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 sm:gap-10">
            <div>
              <p className="font-sans text-[12.5px] font-medium text-[#475569]">
                Total Contract
              </p>
              <p className="mt-1 font-serif text-[24px] font-semibold text-[#062f58]">
                ₱90,000.00
              </p>
            </div>
            <div>
              <p className="font-sans text-[12.5px] font-medium text-[#475569]">
                Paid to Date
              </p>
              <p className="mt-1 font-serif text-[24px] font-semibold text-[#309a62]">
                ₱31,500.00
              </p>
            </div>
            <div>
              <p className="font-sans text-[12.5px] font-medium text-[#475569]">
                Remaining Balance
              </p>
              <p className="mt-1 font-serif text-[24px] font-semibold text-[#0a5b91]">
                ₱58,500.00
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-[10px]">
            <button
              type="button"
              onClick={() => setAgreementOpen(true)}
              className="inline-flex h-[40px] cursor-pointer items-center justify-center rounded-[10px] border border-[#0a5b91]/35 bg-white px-[18px] font-sans text-[13.5px] font-semibold text-[#062f58] transition-colors hover:border-[#0a5b91] hover:bg-[#a0dbf3]/20"
            >
              Download Signed Agreement (PDF)
            </button>
            <Link
              href="/portal/checkout"
              className="inline-flex h-[40px] items-center justify-center rounded-[10px] bg-[#062f58] px-[18px] font-sans text-[13.5px] font-semibold text-white transition-colors hover:bg-[#0a5b91]"
            >
              Pay Next Due — ₱3,500.00
            </Link>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-[22px]">
          <div className="h-[9px] w-full overflow-hidden rounded-full bg-[#a0dbf3]/35">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0a5b91] to-[#309a62]"
              style={{ width: "35%" }}
            />
          </div>
          <div className="mt-[8px] flex items-center justify-between font-sans text-[12.5px]">
            <span className="font-semibold text-[#062f58]">35% completed</span>
            <span className="text-[#475569]">11 of 36 installments paid</span>
          </div>
        </div>
      </section>

      {/* Installment Payment Schedule Table */}
      <section className="mt-[18px] overflow-hidden rounded-[18px] border border-[#a0dbf3]/80 bg-white shadow-[0_8px_24px_rgba(6,47,88,0.05)]">
        <div className="border-b border-[#a0dbf3]/50 px-[24px] py-[16px]">
          <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
            Installment Payment Schedule
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#a0dbf3]/60 bg-[#a0dbf3]/16 font-sans text-[11.5px] font-semibold tracking-[0.04em] text-[#062f58]">
                <th className="px-[24px] py-[12px]">INSTALLMENT</th>
                <th className="px-[16px] py-[12px]">DUE DATE</th>
                <th className="px-[16px] py-[12px]">AMOUNT DUE</th>
                <th className="px-[16px] py-[12px]">PAYMENT METHOD</th>
                <th className="px-[16px] py-[12px]">STATUS</th>
                <th className="px-[24px] py-[12px]">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#a0dbf3]/35 font-sans text-[14px]">
              {visibleRows.map((row) => (
                <tr
                  key={row.installmentNo}
                  className={
                    row.status === "DUE IN 5 DAYS"
                      ? "bg-[#a0dbf3]/14"
                      : "hover:bg-[#a0dbf3]/8"
                  }
                >
                  <td className="px-[24px] py-[12px] font-semibold text-[#062f58]">
                    {row.label}
                  </td>
                  <td className="px-[16px] py-[12px] text-[#475569]">
                    {row.dueDate}
                  </td>
                  <td className="px-[16px] py-[12px] font-semibold text-[#062f58]">
                    {row.amountFormatted}
                  </td>
                  <td className="px-[16px] py-[12px] text-[#475569]">
                    {row.method}
                  </td>
                  <td className="px-[16px] py-[12px]">
                    {row.status === "PAID" ? (
                      <span className="inline-flex rounded-full bg-[#309a62]/15 px-[10px] py-[3px] font-sans text-[11.5px] font-bold text-[#309a62]">
                        PAID
                      </span>
                    ) : row.status === "DUE IN 5 DAYS" ? (
                      <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-[10px] py-[3px] font-sans text-[11.5px] font-bold text-amber-800">
                        DUE IN 5 DAYS
                      </span>
                    ) : (
                      <span className="inline-flex rounded-full bg-[#a0dbf3]/25 px-[10px] py-[3px] font-sans text-[11.5px] font-semibold text-[#0a5b91]">
                        UPCOMING
                      </span>
                    )}
                  </td>
                  <td className="px-[24px] py-[12px]">
                    {row.receiptNo ? (
                      <button
                        type="button"
                        onClick={() => setPreviewReceipt(row)}
                        className="cursor-pointer font-sans text-[13.5px] font-medium text-[#0a5b91] hover:text-[#062f58] hover:underline"
                      >
                        Download Receipt {row.receiptNo}
                      </button>
                    ) : (
                      <Link
                        href={`/portal/checkout?installment=${row.installmentNo}`}
                        className={`inline-flex h-[30px] items-center justify-center rounded-[8px] px-[14px] font-sans text-[13px] font-semibold transition-colors ${
                          row.status === "DUE IN 5 DAYS"
                            ? "bg-[#062f58] text-white hover:bg-[#0a5b91]"
                            : "border border-[#0a5b91]/35 bg-white text-[#062f58] hover:border-[#0a5b91] hover:bg-[#a0dbf3]/20"
                        }`}
                      >
                        Pay Online
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Table Footer: Reminder Toggle + Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#a0dbf3]/50 bg-white px-[24px] py-[14px]">
          <div className="flex items-center gap-[10px]">
            <button
              type="button"
              role="switch"
              aria-checked={remindersEnabled}
              onClick={() => setRemindersEnabled((v) => !v)}
              className={`relative inline-flex h-[22px] w-[40px] shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                remindersEnabled ? "bg-[#309a62]" : "bg-[#94a3b8]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`inline-block size-[16px] rounded-full bg-white shadow-xs transition-transform ${
                  remindersEnabled ? "translate-x-[20px]" : "translate-x-[4px]"
                }`}
              />
            </button>
            <span className="font-sans text-[13.5px] font-medium text-[#062f58]">
              Receive T-5 Day SMS &amp; Email Payment Reminders
            </span>
          </div>

          <div className="flex items-center gap-3 font-sans text-[13.5px] text-[#475569]">
            <span>
              Showing {startIdx + 1}–{endIdx} of {PRE_NEED_INSTALLMENTS.length}
            </span>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-[#a0dbf3] text-[#062f58] disabled:cursor-not-allowed disabled:opacity-40"
              >
                ‹
              </button>
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                (p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p)}
                    className={`inline-flex size-7 cursor-pointer items-center justify-center rounded-md font-semibold transition-colors ${
                      p === page
                        ? "bg-[#062f58] text-white"
                        : "text-[#062f58] hover:bg-[#a0dbf3]/25"
                    }`}
                  >
                    {p}
                  </button>
                )
              )}
              <button
                type="button"
                disabled={page === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-[#a0dbf3] text-[#062f58] disabled:cursor-not-allowed disabled:opacity-40"
              >
                ›
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Official Receipt Preview Modal */}
      {previewReceipt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#062f58]/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="or-preview-title"
        >
          <div className="w-full max-w-[400px] rounded-[20px] border border-[#a0dbf3] bg-white p-6 shadow-[0_24px_60px_rgba(6,47,88,0.22)]">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-[11.5px] font-semibold text-[#0a5b91]">
                  OFFICIAL RECEIPT PREVIEW
                </p>
                <h3
                  id="or-preview-title"
                  className="mt-1 font-serif text-[22px] font-semibold text-[#062f58]"
                >
                  {previewReceipt.receiptNo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewReceipt(null)}
                aria-label="Close receipt preview"
                className="cursor-pointer rounded-lg p-1 text-[#475569] hover:bg-[#a0dbf3]/20"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 divide-y divide-[#a0dbf3]/45 rounded-[12px] border border-[#a0dbf3]/70 bg-[#a0dbf3]/12 px-4 py-2 font-sans text-[13.5px]">
              <div className="flex justify-between py-2">
                <span className="text-[#475569]">Payee</span>
                <span className="font-semibold text-[#062f58]">
                  MCC Funeral Corp. – Mati
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-[#475569]">Contract</span>
                <span className="font-mono font-semibold text-[#062f58]">
                  IC-PN-2026-8821
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-[#475569]">Installment</span>
                <span className="font-semibold text-[#062f58]">
                  {previewReceipt.label} ({previewReceipt.dueDate})
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-[#475569]">Channel</span>
                <span className="font-semibold text-[#062f58]">
                  {previewReceipt.method}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-[#475569]">Amount Paid</span>
                <span className="font-serif text-[17px] font-semibold text-[#309a62]">
                  {previewReceipt.amountFormatted}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPreviewReceipt(null)}
              className="mt-5 h-[42px] w-full cursor-pointer rounded-[10px] bg-[#062f58] font-sans text-[14px] font-semibold text-white hover:bg-[#0a5b91]"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Signed Agreement Summary Modal */}
      {agreementOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#062f58]/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="agreement-modal-title"
        >
          <div className="w-full max-w-[460px] rounded-[20px] border border-[#a0dbf3] bg-white p-6 shadow-[0_24px_60px_rgba(6,47,88,0.22)]">
            <div className="flex items-start justify-between">
              <div>
                <span className="rounded-full bg-[#309a62]/15 px-2.5 py-0.5 font-sans text-[11.5px] font-semibold text-[#309a62]">
                  R.A. 9829 Administrative Copy
                </span>
                <h3
                  id="agreement-modal-title"
                  className="mt-2 font-serif text-[22px] font-semibold text-[#062f58]"
                >
                  Contract IC-PN-2026-8821
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAgreementOpen(false)}
                aria-label="Close agreement dialog"
                className="cursor-pointer rounded-lg p-1 text-[#475569] hover:bg-[#a0dbf3]/20"
              >
                ✕
              </button>
            </div>
            <p className="mt-3 font-sans text-[14px] leading-[1.6] text-[#475569]">
              Static preview mode: the encrypted PDF copy of your 36-Month
              Heritage Advance Plan (stored in S3 object storage with AES-256
              encryption) will download here once connected to backend storage.
            </p>
            <button
              type="button"
              onClick={() => setAgreementOpen(false)}
              className="mt-5 h-[42px] w-full cursor-pointer rounded-[10px] bg-[#062f58] font-sans text-[14px] font-semibold text-white hover:bg-[#0a5b91]"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
