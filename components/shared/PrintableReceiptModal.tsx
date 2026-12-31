"use client";

import type { OfficialReceiptRecord } from "@/types/domain";

interface PrintableReceiptModalProps {
  receipt: OfficialReceiptRecord | null;
  onClose: () => void;
}

export function PrintableReceiptModal({
  receipt,
  onClose,
}: PrintableReceiptModalProps) {
  if (!receipt) return null;

  function handlePrint80mm() {
    document.body.classList.add("printing-80mm-receipt");
    window.print();
    setTimeout(() => {
      document.body.classList.remove("printing-80mm-receipt");
    }, 400);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#062f58]/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="printable-or-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[420px] rounded-[20px] border border-[#a0dbf3] bg-white p-6 shadow-[0_24px_60px_rgba(6,47,88,0.28)]">
        <div className="no-print mb-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#309a62]/15 px-2.5 py-0.5 font-sans text-[11.5px] font-semibold text-[#309a62]">
            <span className="inline-block size-[6px] rounded-full bg-[#309a62]" />
            80mm Thermal Ready
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Official Receipt"
            className="cursor-pointer rounded-lg p-1.5 text-[#475569] hover:bg-[#a0dbf3]/20 hover:text-[#062f58]"
          >
            ✕
          </button>
        </div>

        {/* 80mm Thermal Printable Slip */}
        <div className="eternacare-80mm-slip mx-auto w-full max-w-[320px] rounded-[12px] border border-dashed border-[#0a5b91]/45 bg-white p-4 font-mono text-[12px] text-[#062f58]">
          <div className="border-b border-dashed border-[#0a5b91]/40 pb-2.5 text-center">
            <p className="font-serif text-[16px] font-bold tracking-tight text-[#062f58]">
              MCC FUNERAL CORPORATION
            </p>
            <p className="text-[10.5px] text-[#475569]">
              EternaCare System · Brgy. Menzi, Mati City
            </p>
            <p className="text-[10.5px] text-[#475569]">
              Davao Oriental · Care Beyond a Lifetime.
            </p>
            <p
              id="printable-or-title"
              className="mt-1.5 inline-block rounded border border-[#062f58] px-2 py-0.5 text-[11px] font-bold"
            >
              OFFICIAL RECEIPT: {receipt.receiptNumber}
            </p>
          </div>

          <div className="mt-2.5 flex flex-col gap-1.5 text-[11.5px]">
            <div className="flex justify-between gap-2">
              <span className="text-[#475569]">Date/Time:</span>
              <span className="text-right font-semibold">{receipt.issuedAt}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#475569]">Issued To:</span>
              <span className="text-right font-semibold">{receipt.issuedTo}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#475569]">Contract/Case:</span>
              <span className="text-right font-semibold">
                {receipt.referenceCode}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#475569]">Channel:</span>
              <span className="text-right font-semibold">
                {receipt.paymentChannel}
              </span>
            </div>
            {receipt.externalRef && (
              <div className="flex justify-between gap-2">
                <span className="text-[#475569]">Gateway Ref:</span>
                <span className="text-right">{receipt.externalRef}</span>
              </div>
            )}
          </div>

          <div className="my-2.5 border-y border-dashed border-[#0a5b91]/40 py-2">
            <p className="text-[10.5px] text-[#475569]">PARTICULARS</p>
            <p className="mt-0.5 text-[11.5px] font-semibold leading-snug">
              {receipt.particulars}
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-bold">AMOUNT PAID</span>
              <span className="text-[15px] font-bold text-[#309a62]">
                ₱
                {receipt.amount.toLocaleString("en-PH", {
                  minimumFractionDigits: 2,
                })}
              </span>
            </div>
            {receipt.balanceAfter !== null && (
              <div className="mt-1 flex justify-between text-[11px]">
                <span className="text-[#475569]">Remaining Balance:</span>
                <span className="font-semibold">
                  ₱
                  {receipt.balanceAfter.toLocaleString("en-PH", {
                    minimumFractionDigits: 2,
                  })}
                </span>
              </div>
            )}
          </div>

          <div className="text-center text-[10.5px] text-[#475569]">
            <p>Issued By: {receipt.cashierName}</p>
            <p className="mt-0.5">
              R.A. 10173 Protected · Keep this receipt for your records.
            </p>
          </div>
        </div>

        <div className="no-print mt-4 flex gap-2.5">
          <button
            type="button"
            onClick={handlePrint80mm}
            className="inline-flex h-[42px] flex-1 cursor-pointer items-center justify-center rounded-[10px] bg-[#062f58] px-4 font-sans text-[13.5px] font-semibold text-white transition-colors hover:bg-[#0a5b91]"
          >
            Print 80mm Receipt
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-[42px] cursor-pointer items-center justify-center rounded-[10px] border border-[#a0dbf3] bg-white px-4 font-sans text-[13.5px] font-semibold text-[#062f58] hover:bg-[#a0dbf3]/20"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
