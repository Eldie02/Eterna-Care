import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "My Arrangement Tracker — EternaCare Family Portal",
  description:
    "Track live funeral service milestones, chapel schedule, P.D. 856 compliance documents, and SMS/email updates.",
};

const STEPPER_STAGES = [
  { step: 1, title: "Intake Submitted", status: "Done", state: "done" as const },
  {
    step: 2,
    title: "P.D. 856 Permit Verified",
    status: "Done",
    state: "done" as const,
  },
  {
    step: 3,
    title: "Chapel & Crew Scheduled",
    status: "Active",
    state: "active" as const,
  },
  {
    step: 4,
    title: "Viewing in Progress",
    status: "Next",
    state: "upcoming" as const,
  },
  { step: 5, title: "Interment", status: "Later", state: "upcoming" as const },
];

const SCHEDULE_ROWS = [
  { label: "Viewing chapel", value: "Chapel A — Menzi Complex" },
  { label: "Viewing dates", value: "30 Dec 2026 – 01 Jan 2027" },
  { label: "Viewing hours", value: "8:00 AM – 9:00 PM" },
  { label: "Licensed embalmer", value: "Assigned" },
  { label: "Scheduled interment", value: "02 Jan 2027 · 10:00 AM" },
] as const;

const PACKAGE_ROWS = [
  { label: "Heritage Memorial Package", value: "₱85,000.00", strong: true },
  { label: "Casket CSK-MAH-01 (Locked)", value: "Included", strong: false },
  {
    label: "Chapel A viewing, floral tributes, hearse",
    value: "Included",
    strong: false,
  },
  {
    label: "Nameplate note",
    value: "“Roberto Santos · Beloved Father”",
    strong: false,
  },
] as const;

const UPDATES_LOG = [
  {
    title: "Chapel A Confirmed",
    meta: "SMS via Semaphore · 29 Dec, 9:05 AM",
    tone: "green" as const,
  },
  {
    title: "Deposit Receipt Sent",
    meta: "Email via SendGrid · 28 Dec, 4:40 PM",
    tone: "ocean" as const,
  },
  {
    title: "Permit Verified",
    meta: "SMS via Semaphore · 28 Dec, 4:02 PM",
    tone: "green" as const,
  },
] as const;

export default function ArrangementsPage() {
  return (
    <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-[28px] md:px-10">
      {/* Case Header */}
      <section className="flex flex-col justify-between gap-4 rounded-[18px] border border-[#a0dbf3]/80 bg-white px-[26px] py-[20px] shadow-[0_8px_24px_rgba(6,47,88,0.05)] md:flex-row md:items-center">
        <div>
          <p className="font-mono text-[12px] font-semibold tracking-[0.04em] text-[#0a5b91]">
            Case No. EC-SVC-2026-0041
          </p>
          <h1 className="mt-1 font-serif text-[26px] font-semibold leading-[1.2] text-[#062f58] sm:text-[30px]">
            In Loving Memory of Roberto Santos
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-[18px]">
          <span className="inline-flex items-center gap-[6px] rounded-full bg-[#309a62]/15 px-[12px] py-[5px] font-sans text-[12px] font-bold tracking-[0.04em] text-[#309a62]">
            <span
              aria-hidden="true"
              className="inline-block size-[7px] rounded-full bg-[#309a62]"
            />
            CONFIRMED
          </span>

          <div className="border-l border-[#a0dbf3]/60 pl-[18px] font-sans text-[13.5px] leading-[1.45]">
            <p className="font-semibold text-[#062f58]">
              Funeral Director: A. Villaruel (sample)
            </p>
            <p className="text-[#475569]">Mati Desk: +63 917 000 0000</p>
          </div>
        </div>
      </section>

      {/* 5-Step Progress Stepper */}
      <section
        aria-label="Arrangement progress"
        className="mt-[16px] rounded-[18px] border border-[#a0dbf3]/80 bg-white px-[24px] py-[18px] shadow-[0_6px_20px_rgba(6,47,88,0.04)]"
      >
        <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {STEPPER_STAGES.map((stage) => (
            <li key={stage.step} className="flex items-center gap-[10px]">
              <span
                aria-hidden="true"
                className={`inline-flex size-[30px] shrink-0 items-center justify-center rounded-full font-sans text-[13px] font-bold ${
                  stage.state === "done"
                    ? "bg-[#309a62] text-white"
                    : stage.state === "active"
                      ? "bg-[#062f58] text-white ring-4 ring-[#74d0ea]/45"
                      : "border border-[#a0dbf3] bg-[#a0dbf3]/20 text-[#0a5b91]"
                }`}
              >
                {stage.state === "done" ? "✓" : stage.step}
              </span>
              <div className="min-w-0 leading-tight">
                <p
                  className={`truncate font-sans text-[13.5px] font-semibold ${
                    stage.state === "upcoming"
                      ? "text-[#475569]"
                      : "text-[#062f58]"
                  }`}
                >
                  {stage.title}
                </p>
                <p
                  className={`mt-0.5 font-sans text-[11.5px] font-medium ${
                    stage.state === "done"
                      ? "text-[#309a62]"
                      : stage.state === "active"
                        ? "text-[#0a5b91]"
                        : "text-[#64748b]"
                  }`}
                >
                  {stage.status}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* 2-Column Detail Grid */}
      <div className="mt-[18px] grid grid-cols-1 gap-[20px] lg:grid-cols-[1.42fr_1fr]">
        {/* Left Column */}
        <div className="flex flex-col gap-[18px]">
          {/* Chapel & Service Schedule */}
          <section className="overflow-hidden rounded-[18px] border border-[#a0dbf3]/80 bg-white shadow-[0_8px_24px_rgba(6,47,88,0.05)]">
            <div className="relative h-[136px] w-full">
              <Image
                src="/images/gallery-chapel.png"
                alt="Chapel A viewing sanctuary at Menzi Complex"
                fill
                loading="eager"
                sizes="(max-width: 1024px) 100vw, 720px"
                className="object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#062f58]/80 via-[#062f58]/20 to-transparent"
              />
              <div className="absolute bottom-3 left-[24px] right-[24px] flex items-end justify-between">
                <div>
                  <span className="font-sans text-[11px] font-semibold tracking-[0.06em] text-[#74d0ea]">
                    RESERVED VIEWING SANCTUARY
                  </span>
                  <h2 className="font-serif text-[20px] font-semibold text-white">
                    Chapel &amp; Service Schedule
                  </h2>
                </div>
                <span className="rounded-full bg-white/95 px-3 py-1 font-sans text-[11.5px] font-semibold text-[#062f58]">
                  Chapel A
                </span>
              </div>
            </div>

            <div className="divide-y divide-[#a0dbf3]/40 px-[24px] py-[8px]">
              {SCHEDULE_ROWS.map((row) => (
                <div
                  key={row.label}
                  className="flex flex-wrap items-center justify-between gap-2 py-[11px] font-sans text-[14px]"
                >
                  <span className="text-[#475569]">{row.label}</span>
                  <span className="font-semibold text-[#062f58]">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Selected Package & Memorial Items */}
          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-[24px] shadow-[0_8px_24px_rgba(6,47,88,0.05)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
                Selected Package &amp; Memorial Items
              </h2>
              <Link
                href="/portal/catalog"
                className="font-sans text-[13px] font-semibold text-[#0a5b91] hover:underline"
              >
                Browse add-ons →
              </Link>
            </div>

            {/* Locked Casket Visual Preview Strip */}
            <div className="mt-[14px] flex items-center gap-4 rounded-[12px] border border-[#a0dbf3]/70 bg-[#a0dbf3]/14 p-3">
              <div className="relative h-[58px] w-[92px] shrink-0 overflow-hidden rounded-[8px] border border-[#a0dbf3]/70">
                <Image
                  src="/images/catalog/classic-mahogany-casket.jpg"
                  alt="Classic Mahogany Casket CSK-MAH-01"
                  fill
                  loading="eager"
                  sizes="92px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-sans text-[14px] font-semibold text-[#062f58]">
                  Classic Mahogany Casket · CSK-MAH-01
                </p>
                <p className="font-sans text-[12.5px] text-[#475569]">
                  Locked for Case EC-SVC-2026-0041 · Engraved nameplate ready
                </p>
              </div>
              <span className="hidden rounded-full bg-[#309a62]/15 px-2.5 py-0.5 font-sans text-[11.5px] font-semibold text-[#309a62] sm:inline-flex">
                Locked
              </span>
            </div>

            <div className="mt-[14px] divide-y divide-[#a0dbf3]/40">
              {PACKAGE_ROWS.map((row) => (
                <div
                  key={row.label}
                  className="flex flex-wrap items-center justify-between gap-2 py-[10px] font-sans text-[14px]"
                >
                  <span className="text-[#475569]">{row.label}</span>
                  <span
                    className={
                      row.strong
                        ? "font-semibold text-[#062f58]"
                        : "font-medium text-[#062f58]"
                    }
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-[12px] flex items-center justify-between border-t border-[#74d0ea]/70 pt-[14px]">
              <span className="font-sans text-[15px] font-semibold text-[#062f58]">
                Total
              </span>
              <span className="font-serif text-[22px] font-semibold text-[#062f58]">
                ₱85,000.00
              </span>
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-[18px]">
          {/* Compliance & Documents */}
          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-[24px] shadow-[0_8px_24px_rgba(6,47,88,0.05)]">
            <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
              Compliance &amp; Documents
            </h2>

            <div className="mt-[16px] flex flex-col gap-[14px] font-sans text-[14px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[#475569]">R.A. 10173 privacy consent</span>
                <span className="font-semibold text-[#062f58]">
                  28 Dec 2026, 3:12 PM
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[#475569]">
                  P.D. 856 death certificate ref.
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#309a62]/15 px-[11px] py-[3px] font-mono text-[12px] font-semibold text-[#309a62]">
                  Verified · DC-2026-0198
                </span>
              </div>
            </div>

            <div className="mt-[16px] rounded-[12px] border border-[#74d0ea]/70 bg-[#a0dbf3]/20 px-[14px] py-[11px] font-sans text-[12.5px] leading-[1.55] text-[#062f58]">
              If a certificate has not been submitted, this shows as “Pending
              Permit Verification” until we receive it.
            </div>
          </section>

          {/* Recent SMS & Email Updates */}
          <section className="flex-1 rounded-[18px] border border-[#a0dbf3]/80 bg-white p-[24px] shadow-[0_8px_24px_rgba(6,47,88,0.05)]">
            <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
              Recent SMS &amp; Email Updates
            </h2>
            <p className="mt-[4px] font-sans text-[12.5px] font-medium text-[#0a5b91]">
              Sent to +63 917 ••• ••42
            </p>

            <ul className="mt-[18px] flex flex-col gap-[16px]">
              {UPDATES_LOG.map((entry) => (
                <li key={entry.title} className="flex items-start gap-[12px]">
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 inline-block size-[9px] shrink-0 rounded-full ${
                      entry.tone === "green" ? "bg-[#309a62]" : "bg-[#0a5b91]"
                    }`}
                  />
                  <div className="leading-snug">
                    <p className="font-sans text-[14.5px] font-semibold text-[#062f58]">
                      {entry.title}
                    </p>
                    <p className="mt-0.5 font-sans text-[12.5px] text-[#475569]">
                      {entry.meta}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-[22px] border-t border-[#a0dbf3]/45 pt-[16px]">
              <Link
                href="/portal/pre-need"
                className="inline-flex h-[40px] w-full items-center justify-center rounded-[10px] border border-[#0a5b91]/35 bg-[#a0dbf3]/15 font-sans text-[13.5px] font-semibold text-[#062f58] transition-colors hover:border-[#0a5b91] hover:bg-[#a0dbf3]/30"
              >
                View Pre-Need Plan &amp; Receipts →
              </Link>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
