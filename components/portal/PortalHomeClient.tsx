"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { FUNERAL_PACKAGES } from "@/lib/portal-data";

const PORTAL_PATHWAYS = [
  {
    eyebrow: "TRANSPARENT PRICING",
    title: "Compare Funeral Packages",
    description:
      "Compare Standard Dignity, Heritage Memorial, and Executive tiers side-by-side with an add-on cost estimator.",
    href: "/portal/packages",
    cta: "Open Packages",
    image: "/images/catalog/premier-executive-chapel.jpg",
    imageAlt: "Premier executive viewing chapel",
  },
  {
    eyebrow: "LIVE MATI STOCK",
    title: "Memorial Catalog & Holds",
    description:
      "Browse mahogany and narra caskets, Carrara marble urns, ceramic vessels, and granite markers with instant holds.",
    href: "/portal/catalog",
    cta: "Browse Catalog",
    image: "/images/catalog/ceramic-urn.jpg",
    imageAlt: "Artisan ceramic memorial urn",
  },
  {
    eyebrow: "R.A. 9829 RECORDS",
    title: "Pre-Need Plan & Receipts",
    description:
      "Track your 36-month amortization progress, download official receipts, and settle dues via PayMongo QR Ph.",
    href: "/portal/pre-need",
    cta: "View Pre-Need Plan",
    image: "/images/gallery-flowers.png",
    imageAlt: "White memorial lilies arrangement",
  },
] as const;

export function PortalHomeClient() {
  const [requestOpen, setRequestOpen] = useState(false);
  const [contactName, setContactName] = useState("Maria Santos");
  const [contactPhone, setContactPhone] = useState("+63 917 555 0142");
  const [preferredChapel, setPreferredChapel] = useState(
    "Chapel C — Menzi Complex (Available)"
  );
  const [notes, setNotes] = useState("");
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const featuredPackage = FUNERAL_PACKAGES[1]; // Heritage Memorial Package

  function handleArrangementSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittedNotice(
      `Static request logged for ${contactName} (${preferredChapel}). Our 24/7 Mati City director will call ${contactPhone} shortly.`
    );
  }

  return (
    <main className="flex flex-1 flex-col">
      {/* Upgraded Asymmetric Sanctuary Hero */}
      <section className="relative w-full overflow-hidden bg-[#062f58]">
        <Image
          src="/images/catalog/premier-executive-chapel.jpg"
          alt="Sunlit EternaCare memorial viewing sanctuary"
          fill
          priority
          sizes="100vw"
          className="pointer-events-none object-cover opacity-30"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#062f58]/95 via-[#062f58]/86 to-[#062f58]/78"
        />

        <div className="relative z-10 mx-auto grid w-full max-w-[1280px] grid-cols-1 items-center gap-[36px] px-6 py-[48px] md:px-10 lg:grid-cols-[1.15fr_1fr] lg:py-[56px]">
          {/* Left Hero Column */}
          <div className="flex flex-col items-start">
            <div className="inline-flex items-center gap-[8px] rounded-full border border-[#74d0ea]/45 bg-white/10 px-[13px] py-[4px] backdrop-blur-xs">
              <span
                aria-hidden="true"
                className="inline-block size-[7px] rounded-full bg-[#309a62]"
              />
              <span className="font-sans text-[12px] font-medium text-[#a0dbf3]">
                Welcome back, Maria Santos · Mati City Family Portal
              </span>
            </div>

            <h1 className="mt-[18px] font-serif text-[36px] font-semibold leading-[1.14] tracking-[-0.015em] text-white sm:text-[46px]">
              Care Beyond a Lifetime.
            </h1>

            <span
              aria-hidden="true"
              className="mt-[14px] inline-block h-[2.5px] w-[56px] rounded-full bg-[#74d0ea]"
            />

            <p className="mt-[16px] max-w-[560px] font-sans text-[15.5px] font-normal leading-[1.65] text-[#a0dbf3]">
              Everything your family needs in one serene dashboard — check live
              chapel availability, follow P.D. 856 permits, reserve memorial
              items, and settle installments securely via QR Ph or GCash.
            </p>

            <div className="mt-[26px] flex flex-wrap items-center gap-[12px]">
              <button
                type="button"
                onClick={() => {
                  setSubmittedNotice(null);
                  setRequestOpen(true);
                }}
                className="inline-flex h-[44px] cursor-pointer items-center justify-center rounded-[10px] bg-white px-[22px] font-sans text-[14.5px] font-semibold text-[#062f58] transition-colors hover:bg-[#a0dbf3]"
              >
                Request Immediate Arrangement
              </button>
              <Link
                href="/portal/packages"
                className="inline-flex h-[44px] items-center justify-center rounded-[10px] border border-[#74d0ea]/55 bg-[#0a5b91]/80 px-[22px] font-sans text-[14.5px] font-semibold text-white transition-colors hover:bg-[#0a5b91]"
              >
                Compare Funeral Packages →
              </Link>
            </div>
          </div>

          {/* Right Hero Column: Live Family Sanctuary Snapshot Card */}
          <div className="rounded-[20px] border border-[#74d0ea]/40 bg-white/96 p-[22px] text-[#0f172a] shadow-[0_24px_60px_rgba(3,18,36,0.35)] backdrop-blur-md">
            <div className="flex items-center justify-between gap-2 border-b border-[#a0dbf3]/60 pb-[12px]">
              <span className="font-sans text-[12px] font-semibold tracking-[0.05em] text-[#0a5b91]">
                YOUR FAMILY SNAPSHOT
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#309a62]/15 px-2.5 py-0.5 font-sans text-[11px] font-semibold text-[#309a62]">
                <span className="inline-block size-[6px] rounded-full bg-[#309a62]" />
                Synced Live
              </span>
            </div>

            {/* Active Arrangement Summary */}
            <div className="mt-[14px] rounded-[12px] border border-[#a0dbf3]/70 bg-[#a0dbf3]/14 p-[14px]">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-[11px] font-semibold text-[#0a5b91]">
                    ACTIVE CASE · EC-SVC-2026-0041
                  </p>
                  <p className="mt-0.5 font-serif text-[17px] font-semibold text-[#062f58]">
                    Roberto Santos — Chapel A Confirmed
                  </p>
                </div>
                <Link
                  href="/portal/arrangements"
                  className="shrink-0 font-sans text-[12px] font-semibold text-[#0a5b91] hover:underline"
                >
                  Track →
                </Link>
              </div>
              <div className="mt-[10px] h-[6px] w-full overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#0a5b91] to-[#309a62]"
                  style={{ width: "60%" }}
                />
              </div>
              <p className="mt-[6px] font-sans text-[11.5px] text-[#475569]">
                Step 3 of 5 · P.D. 856 Verified · Viewing starts 30 Dec, 8:00 AM
              </p>
            </div>

            {/* Upcoming Pre-Need Payment */}
            <div className="mt-[12px] flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#a0dbf3]/70 bg-white p-[14px]">
              <div>
                <p className="font-mono text-[11px] font-semibold text-[#0a5b91]">
                  PRE-NEED · IC-PN-2026-8821
                </p>
                <p className="mt-0.5 font-sans text-[14px] font-semibold text-[#062f58]">
                  Installment #12 ·{" "}
                  <span className="text-[#0a5b91]">₱3,500.00</span>
                </p>
                <p className="font-sans text-[11.5px] font-medium text-[#0a5b91]">
                  Due in 5 days (03 Jan 2027) · 35% plan completed
                </p>
              </div>
              <Link
                href="/portal/checkout"
                className="inline-flex h-[36px] items-center justify-center rounded-[9px] bg-[#062f58] px-[14px] font-sans text-[12.5px] font-semibold text-white transition-colors hover:bg-[#0a5b91]"
              >
                Pay via QR Ph
              </Link>
            </div>

            {/* Live Chapel Strip */}
            <div className="mt-[12px] grid grid-cols-3 gap-[8px]">
              <div className="rounded-[9px] border border-[#74d0ea]/60 bg-[#a0dbf3]/15 px-2.5 py-2">
                <p className="font-sans text-[11.5px] font-semibold text-[#062f58]">
                  Chapel A
                </p>
                <p className="font-sans text-[11px] text-[#0a5b91]">
                  Your booking
                </p>
              </div>
              <div className="rounded-[9px] border border-slate-200 bg-slate-50 px-2.5 py-2">
                <p className="font-sans text-[11.5px] font-semibold text-[#062f58]">
                  Chapel B
                </p>
                <p className="font-sans text-[11px] text-[#475569]">
                  Reserved 11:30
                </p>
              </div>
              <div className="rounded-[9px] border border-[#309a62]/35 bg-[#309a62]/10 px-2.5 py-2">
                <p className="font-sans text-[11.5px] font-semibold text-[#062f58]">
                  Chapel C
                </p>
                <p className="font-sans text-[11px] font-medium text-[#309a62]">
                  Available now
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Guided Portal Pathways (Makes Home Distinct from Packages) */}
      <section className="mx-auto w-full max-w-[1280px] px-6 py-[44px] md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-sans text-[12px] font-semibold tracking-[0.06em] text-[#0a5b91]">
              FAMILY CARE HUB
            </p>
            <h2 className="mt-1 font-serif text-[28px] font-semibold leading-[1.2] text-[#062f58] sm:text-[32px]">
              How can we support your family today?
            </h2>
          </div>
          <Link
            href="/portal/packages"
            className="font-sans text-[13.5px] font-semibold text-[#0a5b91] hover:text-[#062f58] hover:underline"
          >
            View all 3 Funeral Packages →
          </Link>
        </div>

        <div className="mt-[24px] grid grid-cols-1 gap-[22px] md:grid-cols-3">
          {PORTAL_PATHWAYS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group flex flex-col overflow-hidden rounded-[18px] border border-[#a0dbf3]/80 bg-white shadow-[0_8px_24px_rgba(6,47,88,0.05)] transition-all hover:border-[#0a5b91] hover:shadow-[0_16px_38px_rgba(6,47,88,0.1)]"
            >
              <div className="relative h-[165px] w-full overflow-hidden">
                <Image
                  src={item.image}
                  alt={item.imageAlt}
                  fill
                  loading="eager"
                  sizes="(max-width: 768px) 100vw, 384px"
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-[22px]">
                <div>
                  <span className="font-sans text-[11px] font-semibold tracking-[0.06em] text-[#0a5b91]">
                    {item.eyebrow}
                  </span>
                  <h3 className="mt-1 font-serif text-[21px] font-semibold text-[#062f58]">
                    {item.title}
                  </h3>
                  <p className="mt-2 font-sans text-[14px] leading-[1.6] text-[#475569]">
                    {item.description}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 font-sans text-[13.5px] font-semibold text-[#062f58] group-hover:text-[#0a5b91]">
                  {item.cta} <span aria-hidden="true">→</span>
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Most-Chosen Package Spotlight (Links to dedicated /portal/packages) */}
        <div className="mt-[28px] grid grid-cols-1 overflow-hidden rounded-[20px] border border-[#0a5b91]/30 bg-white shadow-[0_12px_32px_rgba(6,47,88,0.07)] lg:grid-cols-[360px_1fr]">
          <div className="relative min-h-[200px] w-full">
            <Image
              src={featuredPackage.image}
              alt={featuredPackage.imageAlt}
              fill
              loading="eager"
              sizes="(max-width: 1024px) 100vw, 360px"
              className="object-cover"
            />
            <span className="absolute left-4 top-4 rounded-full bg-[#309a62] px-3 py-1 font-sans text-[11.5px] font-semibold text-white">
              Most Chosen in Mati City
            </span>
          </div>
          <div className="flex flex-col justify-between gap-4 p-[26px] sm:flex-row sm:items-center">
            <div className="max-w-[520px]">
              <p className="font-sans text-[11.5px] font-semibold tracking-[0.06em] text-[#0a5b91]">
                FEATURED SERVICE PACKAGE
              </p>
              <h3 className="mt-1 font-serif text-[25px] font-semibold text-[#062f58]">
                {featuredPackage.name} — {featuredPackage.priceFormatted}
              </h3>
              <p className="mt-2 font-sans text-[14px] leading-[1.6] text-[#475569]">
                Includes Chapel A/B viewing, Classic Mahogany Casket
                (CSK-MAH-01), fresh floral tributes, hearse transport, and
                automated family updates. Available as full payment or 36-month
                pre-need plan.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-2.5 sm:items-end">
              <Link
                href="/portal/packages"
                className="inline-flex h-[42px] items-center justify-center rounded-[10px] bg-[#062f58] px-5 font-sans text-[14px] font-semibold text-white transition-colors hover:bg-[#0a5b91]"
              >
                Compare All 3 Packages →
              </Link>
              <span className="font-sans text-[12px] text-[#475569]">
                Includes side-by-side matrix &amp; add-on estimator
              </span>
            </div>
          </div>
        </div>

        {/* Trust Strip */}
        <div className="mt-[28px] grid grid-cols-1 gap-4 rounded-[16px] border border-[#a0dbf3]/80 bg-white px-[28px] py-[20px] shadow-[0_6px_20px_rgba(6,47,88,0.04)] sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-[10px]">
            <span className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-lg bg-[#a0dbf3]/25 text-[#062f58]">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
            </span>
            <span className="font-sans text-[13.5px] font-medium text-[#062f58]">
              Menzi, Mati City Chapels
            </span>
          </div>

          <div className="flex items-center gap-[10px]">
            <span className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-lg bg-[#309a62]/15 text-[#309a62]">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </span>
            <span className="font-sans text-[13.5px] font-medium text-[#062f58]">
              24/7 Licensed Mortuary Care
            </span>
          </div>

          <div className="flex items-center gap-[10px]">
            <span className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-lg bg-[#a0dbf3]/25 text-[#0a5b91]">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect width="20" height="14" x="2" y="5" rx="2" />
                <line x1="2" x2="22" y1="10" y2="10" />
              </svg>
            </span>
            <span className="font-sans text-[13.5px] font-medium text-[#062f58]">
              GCash, QR Ph &amp; Card via PayMongo
            </span>
          </div>

          <div className="flex items-center gap-[10px]">
            <span className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-lg bg-[#309a62]/15 text-[#309a62]">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </span>
            <span className="font-sans text-[13.5px] font-medium text-[#062f58]">
              R.A. 10173 Data Privacy Protected
            </span>
          </div>
        </div>
      </section>

      {/* Immediate Arrangement Modal */}
      {requestOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#062f58]/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="immediate-req-title"
        >
          <div className="w-full max-w-[480px] rounded-[20px] border border-[#a0dbf3] bg-white p-6 shadow-[0_24px_64px_rgba(6,47,88,0.25)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="rounded-full bg-[#309a62]/15 px-2.5 py-0.5 font-sans text-[11.5px] font-semibold text-[#309a62]">
                  24/7 Priority Dispatch
                </span>
                <h2
                  id="immediate-req-title"
                  className="mt-2 font-serif text-[24px] font-semibold text-[#062f58]"
                >
                  Request Immediate Arrangement
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setRequestOpen(false)}
                aria-label="Close arrangement dialog"
                className="cursor-pointer rounded-lg p-1.5 text-[#475569] hover:bg-[#a0dbf3]/20"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleArrangementSubmit}
              className="mt-4 flex flex-col gap-3.5"
            >
              <div className="flex flex-col gap-1">
                <label className="font-sans text-[13px] font-medium text-[#062f58]">
                  Family representative
                </label>
                <input
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  required
                  className="h-[42px] rounded-[10px] border border-[#94a3b8]/80 px-3.5 font-sans text-[14px] text-[#0f172a] focus:border-[#0a5b91] focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-sans text-[13px] font-medium text-[#062f58]">
                  Mobile number (24/7 callback)
                </label>
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  required
                  className="h-[42px] rounded-[10px] border border-[#94a3b8]/80 px-3.5 font-sans text-[14px] text-[#0f172a] focus:border-[#0a5b91] focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-sans text-[13px] font-medium text-[#062f58]">
                  Preferred viewing location
                </label>
                <select
                  value={preferredChapel}
                  onChange={(e) => setPreferredChapel(e.target.value)}
                  className="h-[42px] rounded-[10px] border border-[#94a3b8]/80 bg-white px-3.5 font-sans text-[14px] text-[#0f172a] focus:border-[#0a5b91] focus:outline-none"
                >
                  <option>Chapel C — Menzi Complex (Available)</option>
                  <option>Chapel A — Menzi Complex</option>
                  <option>Chapel B — Menzi Complex</option>
                  <option>Home Wake Setup (Mati City)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-sans text-[13px] font-medium text-[#062f58]">
                  Notes (optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Hospital pick-up location, preferred viewing dates, or special rites"
                  className="rounded-[10px] border border-[#94a3b8]/80 px-3.5 py-2.5 font-sans text-[14px] text-[#0f172a] focus:border-[#0a5b91] focus:outline-none"
                />
              </div>

              {submittedNotice && (
                <div
                  role="status"
                  className="rounded-[10px] border border-[#309a62]/40 bg-[#309a62]/10 p-3 font-sans text-[13px] leading-[1.5] text-[#062f58]"
                >
                  {submittedNotice}
                </div>
              )}

              <button
                type="submit"
                className="mt-1 inline-flex h-[44px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#062f58] font-sans text-[14.5px] font-semibold text-white hover:bg-[#0a5b91]"
              >
                Dispatch 24/7 Coordinator
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
