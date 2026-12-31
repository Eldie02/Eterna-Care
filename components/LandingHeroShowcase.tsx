"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

type ShowcaseTab = "chapels" | "tracker" | "checkout";

const CHAPEL_SLOTS = [
  {
    id: "chapel-a",
    name: "Chapel A",
    shortStatus: "In service",
    detail: "Santos Family Viewing · 8:00 AM – 9:00 PM · Capacity 100 guests",
    available: false,
    tone: "active" as const,
  },
  {
    id: "chapel-b",
    name: "Chapel B",
    shortStatus: "Reserved 11:30",
    detail: "Reyes Memorial Service · Floral setup ready · Capacity 80 guests",
    available: false,
    tone: "reserved" as const,
  },
  {
    id: "chapel-c",
    name: "Chapel C",
    shortStatus: "Available",
    detail: "Open immediately for 3–5 day viewing · Capacity 120 guests",
    available: true,
    tone: "available" as const,
  },
  {
    id: "chapel-d",
    name: "Chapel D",
    shortStatus: "Available",
    detail: "Premier Executive Sanctuary · Open for 5-day viewing · Capacity 150 guests",
    available: true,
    tone: "available" as const,
  },
] as const;

export function LandingHeroShowcase() {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>("chapels");
  const [selectedChapel, setSelectedChapel] = useState<string>("chapel-c");

  const activeChapel =
    CHAPEL_SLOTS.find((c) => c.id === selectedChapel) ?? CHAPEL_SLOTS[2];

  return (
    <div className="flex flex-col gap-[14px]">
      {/* Interactive Preview Mode Switcher */}
      <div
        role="tablist"
        aria-label="Live workspace preview"
        className="grid grid-cols-3 rounded-[12px] border border-[#a0dbf3]/80 bg-white/90 p-[5px] shadow-[0_6px_20px_rgba(6,47,88,0.06)] backdrop-blur-xs"
      >
        {(
          [
            { id: "chapels", label: "Chapel Live View" },
            { id: "tracker", label: "Family Tracker" },
            { id: "checkout", label: "QR Ph Receipts" },
          ] as const
        ).map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={`h-[34px] cursor-pointer rounded-[8px] px-2 font-sans text-[12.5px] font-semibold transition-all ${
                isSelected
                  ? "bg-[#062f58] text-white shadow-xs"
                  : "text-[#475569] hover:bg-[#a0dbf3]/20 hover:text-[#062f58]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Framed Visual + Contextual Live Floating Cards */}
      <div className="relative pb-[46px] lg:pb-[38px]">
        <div className="relative h-[340px] w-full overflow-hidden rounded-[20px] border border-[#a0dbf3]/80 bg-[#062f58]/5 shadow-[0_24px_60px_rgba(6,47,88,0.14)] sm:h-[430px]">
          {activeTab === "chapels" && (
            <Image
              src="/images/gallery-chapel.png"
              alt="Sunlit minimalist memorial viewing chapel with fresh white lilies"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 608px"
              className="object-cover"
            />
          )}
          {activeTab === "tracker" && (
            <Image
              src="/images/catalog/premier-executive-chapel.jpg"
              alt="Serene executive memorial sanctuary"
              fill
              loading="eager"
              sizes="(max-width: 1024px) 100vw, 608px"
              className="object-cover"
            />
          )}
          {activeTab === "checkout" && (
            <Image
              src="/images/gallery-candles.png"
              alt="Warm memorial candlelight tribute"
              fill
              loading="eager"
              sizes="(max-width: 1024px) 100vw, 608px"
              className="object-cover"
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#062f58]/50 via-transparent to-[#062f58]/10"
          />
        </div>

        {/* Tab 1: Interactive Chapel Availability */}
        {activeTab === "chapels" && (
          <>
            <div className="absolute right-[16px] top-[16px] w-[248px] rounded-[14px] border border-[#a0dbf3]/80 bg-white/95 p-[14px] shadow-[0_14px_34px_rgba(6,47,88,0.15)] backdrop-blur-md">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10.5px] font-semibold tracking-[0.04em] text-[#0a5b91]">
                  CASE EC-SVC-2026-0041
                </span>
                <span className="rounded-full bg-[#309a62]/15 px-[9px] py-[2px] font-sans text-[11px] font-semibold text-[#309a62]">
                  Verified
                </span>
              </div>
              <p className="mt-[6px] font-sans text-[14.5px] font-semibold text-[#062f58]">
                Santos Family Viewing
              </p>
              <p className="mt-[2px] font-sans text-[12px] text-[#475569]">
                P.D. 856 Cleared · Chapel A
              </p>
            </div>

            <div className="absolute bottom-0 left-[14px] right-[14px] rounded-[16px] border border-[#a0dbf3]/90 bg-white/96 p-[16px] shadow-[0_18px_42px_rgba(6,47,88,0.18)] backdrop-blur-md sm:left-[20px] sm:right-auto sm:w-[440px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-sans text-[12px] font-semibold text-[#062f58]">
                  Chapel Availability · Today (Click to inspect)
                </span>
                <span className="inline-flex items-center gap-[6px] rounded-full bg-[#309a62]/15 px-[9px] py-[2px] font-sans text-[11px] font-semibold text-[#309a62]">
                  <span
                    aria-hidden="true"
                    className="inline-block size-[6px] rounded-full bg-[#309a62]"
                  />
                  2 of 4 Open
                </span>
              </div>

              <div className="mt-[10px] grid grid-cols-2 gap-[8px] sm:grid-cols-4">
                {CHAPEL_SLOTS.map((slot) => {
                  const isPicked = slot.id === activeChapel.id;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => setSelectedChapel(slot.id)}
                      className={`cursor-pointer rounded-[10px] border px-[10px] py-[8px] text-left transition-all ${
                        isPicked
                          ? "border-[#062f58] bg-[#a0dbf3]/25 ring-2 ring-[#74d0ea]/60"
                          : slot.tone === "available"
                            ? "border-[#309a62]/35 bg-[#309a62]/10 hover:border-[#309a62]"
                            : "border-[#a0dbf3]/60 bg-slate-50 hover:border-[#0a5b91]"
                      }`}
                    >
                      <p className="font-sans text-[11.5px] font-semibold text-[#062f58]">
                        {slot.name}
                      </p>
                      <p
                        className={`font-sans text-[11px] font-medium ${
                          slot.tone === "available"
                            ? "text-[#309a62]"
                            : slot.tone === "active"
                              ? "text-[#0a5b91]"
                              : "text-[#475569]"
                        }`}
                      >
                        {slot.shortStatus}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="mt-[10px] flex flex-wrap items-center justify-between gap-2 border-t border-[#a0dbf3]/50 pt-[10px]">
                <p className="font-sans text-[11.5px] text-[#475569]">
                  <strong className="text-[#062f58]">
                    {activeChapel.name}:
                  </strong>{" "}
                  {activeChapel.detail}
                </p>
                {activeChapel.available && (
                  <Link
                    href="/portal/packages"
                    className="font-sans text-[11.5px] font-semibold text-[#0a5b91] hover:text-[#062f58] hover:underline"
                  >
                    Reserve Chapel C →
                  </Link>
                )}
              </div>
            </div>
          </>
        )}

        {/* Tab 2: Live Family Arrangement Tracker Preview */}
        {activeTab === "tracker" && (
          <div className="absolute bottom-0 left-[14px] right-[14px] rounded-[16px] border border-[#a0dbf3]/90 bg-white/96 p-[18px] shadow-[0_18px_42px_rgba(6,47,88,0.18)] backdrop-blur-md sm:left-[20px] sm:right-[20px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[11px] font-semibold text-[#0a5b91]">
                  FAMILY SELF-SERVICE · EC-SVC-2026-0041
                </p>
                <p className="mt-0.5 font-serif text-[18px] font-semibold text-[#062f58]">
                  In Loving Memory of Roberto Santos
                </p>
              </div>
              <span className="rounded-full bg-[#309a62]/15 px-3 py-1 font-sans text-[11px] font-bold text-[#309a62]">
                CONFIRMED
              </span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-[10px] bg-[#309a62]/12 px-3 py-2">
                <p className="font-sans text-[11px] font-bold text-[#309a62]">
                  ✓ Step 1–2 Done
                </p>
                <p className="font-sans text-[11.5px] text-[#062f58]">
                  P.D. 856 Verified
                </p>
              </div>
              <div className="rounded-[10px] border border-[#0a5b91]/40 bg-[#a0dbf3]/20 px-3 py-2">
                <p className="font-sans text-[11px] font-bold text-[#0a5b91]">
                  ● Step 3 Active
                </p>
                <p className="font-sans text-[11.5px] text-[#062f58]">
                  Chapel A Locked
                </p>
              </div>
              <div className="rounded-[10px] bg-slate-50 px-3 py-2">
                <p className="font-sans text-[11px] font-semibold text-[#475569]">
                  SMS Sent
                </p>
                <p className="font-sans text-[11.5px] text-[#062f58]">
                  Semaphore · 9:05 AM
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-[#a0dbf3]/50 pt-2.5">
              <span className="font-sans text-[12px] text-[#475569]">
                Families abroad track viewing hours without calling front desk
              </span>
              <Link
                href="/portal/arrangements"
                className="shrink-0 font-sans text-[12.5px] font-semibold text-[#0a5b91] hover:text-[#062f58] hover:underline"
              >
                Open Tracker →
              </Link>
            </div>
          </div>
        )}

        {/* Tab 3: Instant QR Ph & PayMongo Receipt Preview */}
        {activeTab === "checkout" && (
          <div className="absolute bottom-0 left-[14px] right-[14px] rounded-[16px] border border-[#a0dbf3]/90 bg-white/96 p-[18px] shadow-[0_18px_42px_rgba(6,47,88,0.18)] backdrop-blur-md sm:left-[20px] sm:right-[20px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[11px] font-semibold text-[#0a5b91]">
                  PAYMONGO QR PH · INSTANT OFFICIAL RECEIPT
                </p>
                <p className="mt-0.5 font-serif text-[18px] font-semibold text-[#062f58]">
                  Contract IC-PN-2026-8821 · Installment #12
                </p>
              </div>
              <span className="font-serif text-[20px] font-semibold text-[#309a62]">
                ₱3,500.00
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 font-sans text-[11.5px]">
              <span className="rounded-full bg-[#309a62]/15 px-2.5 py-1 font-semibold text-[#309a62]">
                ✓ HMAC-SHA256 Verified
              </span>
              <span className="rounded-full bg-[#a0dbf3]/25 px-2.5 py-1 font-semibold text-[#062f58]">
                OR EC-OR-2026-10483 (Preview)
              </span>
              <span className="rounded-full bg-[#0a5b91]/12 px-2.5 py-1 font-semibold text-[#0a5b91]">
                Xero Auto-Synced
              </span>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-[#a0dbf3]/50 pt-2.5">
              <span className="font-sans text-[12px] text-[#475569]">
                GCash, QR Ph, Maya &amp; Cards with 80mm thermal receipts
              </span>
              <Link
                href="/portal/checkout"
                className="shrink-0 font-sans text-[12.5px] font-semibold text-[#0a5b91] hover:text-[#062f58] hover:underline"
              >
                Try QR Checkout →
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
