"use client";

import Image from "next/image";
import Link from "next/link";
import { ChangeEvent, useCallback, useEffect, useState } from "react";
import { PrintableReceiptModal } from "@/components/shared/PrintableReceiptModal";
import { emitDatabaseSync, useDatabaseSync } from "@/lib/utils/client-sync";
import type {
  OfficialReceiptRecord,
  PreNeedContractRecord,
  PreNeedInstallmentRecord,
} from "@/types/domain";

const PAGE_SIZE = 12;

export function PreNeedClient() {
  const [contracts, setContracts] = useState<PreNeedContractRecord[]>([]);
  const [selectedContractId, setSelectedContractId] = useState<number | null>(
    null
  );
  const [installmentsMap, setInstallmentsMap] = useState<
    Record<number, PreNeedInstallmentRecord[]>
  >({});
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const [activeReceipt, setActiveReceipt] =
    useState<OfficialReceiptRecord | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const loadPreNeed = useCallback(async () => {
    try {
      const res = await fetch("/api/pre-need?includeInstallments=true", {
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as {
          contracts: PreNeedContractRecord[];
          installmentsByContract?: Record<number, PreNeedInstallmentRecord[]>;
        };
        const list = json.contracts || [];
        setContracts(list);
        setInstallmentsMap(json.installmentsByContract || {});
        if (list.length > 0) {
          setSelectedContractId((prev) =>
            prev && list.some((c) => c.contractId === prev)
              ? prev
              : list[0].contractId
          );
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPreNeed();
  }, [loadPreNeed]);

  useDatabaseSync(loadPreNeed);

  const contract =
    contracts.find((c) => c.contractId === selectedContractId) ??
    contracts[0] ??
    null;

  const installments = contract
    ? installmentsMap[contract.contractId] || []
    : [];

  const nextUnpaid = installments.find((r) => r.status !== "PAID") ?? null;
  const paidCount = installments.filter((r) => r.status === "PAID").length;
  const pctCompleted =
    contract && contract.contractPrice > 0
      ? Math.min(
          100,
          Math.round((contract.totalPaid / contract.contractPrice) * 100)
        )
      : 0;

  const totalPages = Math.max(1, Math.ceil(installments.length / PAGE_SIZE));
  const startIdx = (page - 1) * PAGE_SIZE;
  const visibleRows = installments.slice(startIdx, startIdx + PAGE_SIZE);
  const endIdx = Math.min(startIdx + PAGE_SIZE, installments.length);

  async function handleToggleReminders() {
    if (!contract) return;
    const nextVal = !contract.remindersEnabled;
    await fetch(`/api/pre-need/${contract.contractId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ remindersEnabled: nextVal }),
    });
    emitDatabaseSync("pre-need");
    await loadPreNeed();
  }

  async function handleOpenReceipt(row: PreNeedInstallmentRecord) {
    const key = row.receiptId
      ? String(row.receiptId)
      : row.receiptNumber || "";
    if (!key) return;
    const res = await fetch(`/api/receipts/${encodeURIComponent(key)}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const json = (await res.json()) as { receipt: OfficialReceiptRecord };
      setActiveReceipt(json.receipt);
    }
  }

  async function handleUploadSignedCopy(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !contract) return;
    setUploadingDoc(true);
    setStatusNotice(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("ownerType", "PRE_NEED_CONTRACT");
      fd.append("ownerId", String(contract.contractId));

      const res = await fetch("/api/documents", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setStatusNotice(json.error || "Document upload failed.");
        return;
      }
      setStatusNotice("Signed agreement copy uploaded & linked in Supabase Storage.");
      emitDatabaseSync("documents");
      await loadPreNeed();
    } finally {
      setUploadingDoc(false);
      e.target.value = "";
    }
  }

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-[28px] md:px-10">
        <div className="h-[220px] animate-pulse rounded-[18px] bg-[#a0dbf3]/20" />
      </main>
    );
  }

  if (!contract) {
    return (
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-[48px] text-center md:px-10">
        <div className="mx-auto max-w-[540px] rounded-[20px] border border-[#a0dbf3] bg-white p-8 shadow-[0_8px_24px_rgba(6,47,88,0.05)]">
          <h1 className="font-serif text-[26px] font-semibold text-[#062f58]">
            No Enrolled Pre-Need Contract Yet
          </h1>
          <p className="mt-2 font-sans text-[14.5px] leading-[1.6] text-[#475569]">
            Submit a 36-month Pre-Need inquiry under Funeral Packages, or ask
            our Mati City Coordinator (ACT-02) to enroll your R.A. 9829
            administrative contract record.
          </p>
          <Link
            href="/portal/packages"
            className="mt-6 inline-flex h-[42px] items-center justify-center rounded-[10px] bg-[#062f58] px-6 font-sans text-[14px] font-semibold text-white hover:bg-[#0a5b91]"
          >
            Explore 36-Month Pre-Need Packages
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-[28px] md:px-10">
      {/* R.A. 9829 Administrative Record Notice */}
      <div className="rounded-[12px] border border-[#74d0ea] bg-[#a0dbf3]/25 px-[18px] py-[11px] font-sans text-[13.5px] leading-[1.5] text-[#062f58]">
        <strong className="font-semibold">
          R.A. 9829 Administrative Record Notice:
        </strong>{" "}
        This portal displays your service agreement record linked to your
        Insurance Commission–authorized provider ({contract.authorizedIssuer}).
      </div>

      {/* Multi-contract selector if customer holds >1 contract */}
      {contracts.length > 1 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {contracts.map((c) => (
            <button
              key={c.contractId}
              type="button"
              onClick={() => {
                setSelectedContractId(c.contractId);
                setPage(1);
              }}
              className={`cursor-pointer rounded-full px-3.5 py-1 font-mono text-[12px] font-semibold ${
                c.contractId === contract.contractId
                  ? "bg-[#062f58] text-white"
                  : "border border-[#a0dbf3] bg-white text-[#062f58]"
              }`}
            >
              {c.contractNumber}
            </button>
          ))}
        </div>
      )}

      {statusNotice && (
        <div className="mt-3 rounded-[12px] border border-[#309a62]/45 bg-[#309a62]/10 px-4 py-2.5 font-sans text-[13px] font-medium text-[#062f58]">
          {statusNotice}
        </div>
      )}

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
                {contract.planTitle}
              </h1>
              <p className="mt-1 font-mono text-[13px] font-medium text-[#0a5b91]">
                Contract {contract.contractNumber} · Enrolled{" "}
                {contract.enrollmentDate}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#309a62]/15 px-[12px] py-[4px] font-sans text-[12px] font-bold tracking-[0.04em] text-[#309a62]">
            <span
              aria-hidden="true"
              className="inline-block size-[7px] rounded-full bg-[#309a62]"
            />
            {contract.status}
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
                ₱
                {contract.contractPrice.toLocaleString("en-PH", {
                  minimumFractionDigits: 2,
                })}
              </p>
            </div>
            <div>
              <p className="font-sans text-[12.5px] font-medium text-[#475569]">
                Paid to Date
              </p>
              <p className="mt-1 font-serif text-[24px] font-semibold text-[#309a62]">
                ₱
                {contract.totalPaid.toLocaleString("en-PH", {
                  minimumFractionDigits: 2,
                })}
              </p>
            </div>
            <div>
              <p className="font-sans text-[12.5px] font-medium text-[#475569]">
                Remaining Balance
              </p>
              <p className="mt-1 font-serif text-[24px] font-semibold text-[#0a5b91]">
                ₱
                {contract.remainingBalance.toLocaleString("en-PH", {
                  minimumFractionDigits: 2,
                })}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-[10px]">
            {contract.agreementDocumentId ? (
              <a
                href={`/api/documents/${contract.agreementDocumentId}`}
                className="inline-flex h-[40px] items-center justify-center rounded-[10px] border border-[#0a5b91]/35 bg-white px-[16px] font-sans text-[13.5px] font-semibold text-[#062f58] transition-colors hover:border-[#0a5b91] hover:bg-[#a0dbf3]/20"
              >
                Download Agreement ({contract.agreementFilename || "PDF"})
              </a>
            ) : null}

            <label className="inline-flex h-[40px] cursor-pointer items-center justify-center rounded-[10px] border border-[#a0dbf3] bg-[#a0dbf3]/18 px-[14px] font-sans text-[13px] font-semibold text-[#062f58] hover:bg-[#a0dbf3]/35">
              {uploadingDoc
                ? "Uploading..."
                : contract.agreementDocumentId
                  ? "Replace Attachment"
                  : "Upload Signed Agreement"}
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={handleUploadSignedCopy}
                className="sr-only"
              />
            </label>

            {nextUnpaid && (
              <Link
                href={`/portal/checkout?contractId=${contract.contractId}&installment=${nextUnpaid.installmentNo}`}
                className="inline-flex h-[40px] items-center justify-center rounded-[10px] bg-[#062f58] px-[18px] font-sans text-[13.5px] font-semibold text-white transition-colors hover:bg-[#0a5b91]"
              >
                Pay Installment #{nextUnpaid.installmentNo} — ₱
                {nextUnpaid.amountDue.toLocaleString("en-PH", {
                  minimumFractionDigits: 2,
                })}
              </Link>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-[22px]">
          <div className="h-[9px] w-full overflow-hidden rounded-full bg-[#a0dbf3]/35">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0a5b91] to-[#309a62]"
              style={{ width: `${pctCompleted}%` }}
            />
          </div>
          <div className="mt-[8px] flex items-center justify-between font-sans text-[12.5px]">
            <span className="font-semibold text-[#062f58]">
              {pctCompleted}% completed
            </span>
            <span className="text-[#475569]">
              {paidCount} of {installments.length} installments paid
            </span>
          </div>
        </div>
      </section>

      {/* Installment Payment Schedule Table */}
      <section className="mt-[18px] overflow-hidden rounded-[18px] border border-[#a0dbf3]/80 bg-white shadow-[0_8px_24px_rgba(6,47,88,0.05)]">
        <div className="border-b border-[#a0dbf3]/50 px-[24px] py-[16px]">
          <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
            {contract.termMonths}-Month Installment Payment Schedule
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#a0dbf3]/60 bg-[#a0dbf3]/16 font-sans text-[11.5px] font-semibold tracking-[0.04em] text-[#062f58]">
                <th className="px-[24px] py-[12px]">INSTALLMENT</th>
                <th className="px-[16px] py-[12px]">DUE DATE</th>
                <th className="px-[16px] py-[12px]">AMOUNT DUE</th>
                <th className="px-[16px] py-[12px]">PAYMENT CHANNEL</th>
                <th className="px-[16px] py-[12px]">STATUS</th>
                <th className="px-[24px] py-[12px]">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#a0dbf3]/35 font-sans text-[14px]">
              {visibleRows.map((row) => (
                <tr
                  key={row.installmentId}
                  className={
                    row.status === "DUE_SOON" || row.status === "OVERDUE"
                      ? "bg-[#a0dbf3]/16"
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
                    ₱
                    {row.amountDue.toLocaleString("en-PH", {
                      minimumFractionDigits: 2,
                    })}
                  </td>
                  <td className="px-[16px] py-[12px] text-[#475569]">
                    {row.paymentChannel || "—"}
                  </td>
                  <td className="px-[16px] py-[12px]">
                    {row.status === "PAID" ? (
                      <span className="inline-flex rounded-full bg-[#309a62]/15 px-[10px] py-[3px] font-sans text-[11.5px] font-bold text-[#309a62]">
                        PAID
                      </span>
                    ) : row.status === "DUE_SOON" ||
                      row.status === "OVERDUE" ? (
                      <span className="inline-flex rounded-full border border-[#0a5b91]/40 bg-[#a0dbf3]/35 px-[10px] py-[3px] font-sans text-[11.5px] font-bold text-[#062f58]">
                        {row.status === "OVERDUE" ? "OVERDUE" : "NEXT DUE"}
                      </span>
                    ) : (
                      <span className="inline-flex rounded-full bg-[#a0dbf3]/20 px-[10px] py-[3px] font-sans text-[11.5px] font-semibold text-[#0a5b91]">
                        UPCOMING
                      </span>
                    )}
                  </td>
                  <td className="px-[24px] py-[12px]">
                    {row.status === "PAID" && row.receiptNumber ? (
                      <button
                        type="button"
                        onClick={() => handleOpenReceipt(row)}
                        className="cursor-pointer font-sans text-[13.5px] font-semibold text-[#0a5b91] hover:text-[#062f58] hover:underline"
                      >
                        Print OR {row.receiptNumber}
                      </button>
                    ) : (
                      <Link
                        href={`/portal/checkout?contractId=${contract.contractId}&installment=${row.installmentNo}`}
                        className={`inline-flex h-[30px] items-center justify-center rounded-[8px] px-[14px] font-sans text-[13px] font-semibold transition-colors ${
                          row.status === "DUE_SOON" || row.status === "OVERDUE"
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
              aria-checked={contract.remindersEnabled}
              onClick={handleToggleReminders}
              className={`relative inline-flex h-[22px] w-[40px] shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                contract.remindersEnabled ? "bg-[#309a62]" : "bg-[#94a3b8]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`inline-block size-[16px] rounded-full bg-white shadow-xs transition-transform ${
                  contract.remindersEnabled
                    ? "translate-x-[20px]"
                    : "translate-x-[4px]"
                }`}
              />
            </button>
            <span className="font-sans text-[13.5px] font-medium text-[#062f58]">
              Receive T-5 Day SMS &amp; Email Payment Reminders
            </span>
          </div>

          <div className="flex items-center gap-3 font-sans text-[13.5px] text-[#475569]">
            <span>
              Showing {installments.length ? startIdx + 1 : 0}–{endIdx} of{" "}
              {installments.length}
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

      <PrintableReceiptModal
        receipt={activeReceipt}
        onClose={() => setActiveReceipt(null)}
      />
    </main>
  );
}
