"use client";

import { useState } from "react";

interface FaqItem {
  question: string;
  answerBefore?: string;
  codeBadge?: string;
  answerAfter: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question:
      "How does EternaCare handle P.D. 856 permits and R.A. 10173 data privacy?",
    answerBefore:
      "Every intake logs timestamped R.A. 10173 privacy consent. If a P.D. 856 death certificate reference is not yet issued, EternaCare flags the case as ",
    codeBadge: "INTAKE_HOLD_PERMIT",
    answerAfter:
      " so preparation can proceed while blocking final interment until verified.",
  },
  {
    question: "Can families pay pre-need installments and deposits online?",
    answerAfter:
      "Yes. Families settle dues via PayMongo using GCash, QR Ph, Maya, or cards — or walk-in cash/check — with instant Official Receipts and Xero sync.",
  },
  {
    question:
      "How do you prevent chapel double-booking and casket stock conflicts?",
    answerAfter:
      "Chapel time slots and memorial SKU reservations use atomic locks so every branch terminal sees live availability and instant conflict alerts.",
  },
  {
    question:
      "Does EternaCare support 80mm thermal receipts and R.A. 9829 Pre-Need plans?",
    answerAfter:
      "Yes — built-in 80mm thermal receipt previews, T-5 day automated reminders, installment progress tracking, and R.A. 9829 record notices come standard.",
  },
];

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <div className="flex w-full flex-col gap-[14px]">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={item.question}
            className={`rounded-[14px] border bg-white transition-colors ${
              isOpen
                ? "border-[#74d0ea] shadow-[0_8px_24px_rgba(6,47,88,0.06)]"
                : "border-[#a0dbf3]/60 hover:border-[#74d0ea]"
            }`}
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? -1 : idx)}
              aria-expanded={isOpen}
              className="flex w-full cursor-pointer items-center justify-between gap-4 px-[24px] py-[20px] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0a5b91]"
            >
              <span className="font-sans text-[16px] font-semibold leading-[1.45] text-[#062f58]">
                {item.question}
              </span>
              <span
                aria-hidden="true"
                className={`inline-flex size-[28px] shrink-0 items-center justify-center rounded-full text-[18px] font-medium transition-colors ${
                  isOpen
                    ? "bg-[#062f58] text-white"
                    : "bg-[#a0dbf3]/25 text-[#0a5b91]"
                }`}
              >
                {isOpen ? "−" : "+"}
              </span>
            </button>

            {isOpen && (
              <div className="px-[24px] pb-[22px] pt-0">
                <p className="font-sans text-[14.5px] leading-[1.65] text-[#475569]">
                  {item.answerBefore}
                  {item.codeBadge && (
                    <code className="mx-0.5 inline-block rounded-[6px] border border-[#74d0ea]/70 bg-[#a0dbf3]/20 px-2 py-0.5 font-mono text-[12px] font-semibold text-[#062f58]">
                      {item.codeBadge}
                    </code>
                  )}
                  {item.answerAfter}
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
