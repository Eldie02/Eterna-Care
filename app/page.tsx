import Image from "next/image";
import Link from "next/link";
import { EternaCareLogo } from "@/components/EternaCareLogo";
import { FaqAccordion } from "@/components/FaqAccordion";
import { LandingHeroShowcase } from "@/components/LandingHeroShowcase";
import { Navbar } from "@/components/Navbar";

const HERO_CHECKS = [
  "Zero chapel double-bookings",
  "R.A. 10173 & P.D. 856 ready",
  "PayMongo & Xero synced",
] as const;

const PARTNERS = [
  "MCC Funeral Corporation",
  "Menzi Memorial Park",
  "Davao Oriental Mortuary",
  "St. Jude Chapel Care",
] as const;

const PROOF_METRICS = [
  { value: "0", label: "Double-booked chapels" },
  { value: "24/7", label: "Family arrangement access" },
  { value: "99.9%", label: "Receipt & ledger accuracy" },
] as const;

const PROBLEM_CARDS = [
  {
    title: "Chapel & Hearse Double-Bookings",
    badge: "Chapel Conflict",
    badgeStyle: "bg-[#062f58]/10 text-[#062f58] border-[#062f58]/30",
    dotColor: "bg-[#062f58]",
    body: "Whiteboards and chat threads fail under 24/7 intake shifts, causing overlapping viewing schedules and last-minute crew reassignments.",
  },
  {
    title: "Unverified Statutory Permits",
    badge: "INTAKE_HOLD_PERMIT",
    badgeStyle: "bg-[#a0dbf3]/30 text-[#062f58] border-[#0a5b91]/40 font-mono",
    dotColor: "bg-[#0a5b91]",
    body: "Missing P.D. 856 death certificate references or unrecorded R.A. 10173 privacy consents stall interments hours before a scheduled service.",
  },
  {
    title: "Fragmented Pre-Need & Walk-In Payments",
    badge: "T-5 Reminder Missed",
    badgeStyle: "bg-[#a0dbf3]/30 text-[#062f58] border-[#0a5b91]/40",
    dotColor: "bg-[#0a5b91]",
    body: "Manual installment tracking across cash, GCash, and bank transfers leads to unposted receipts, overdue balances, and hours of reconciliation.",
  },
  {
    title: "Uninformed Families & Silent Updates",
    badge: "Draft / Unsynced",
    badgeStyle: "bg-[#a0dbf3]/25 text-[#0a5b91] border-[#74d0ea]/70",
    dotColor: "bg-[#0a5b91]",
    body: "Relatives abroad and at home are forced to call the front desk repeatedly just to check viewing hours, casket holds, or official receipts.",
  },
] as const;

const ACTORS = [
  { label: "ACT-01 Bereaved Family", highlight: false },
  { label: "ACT-02 Funeral Staff", highlight: false },
  { label: "ACT-03 Accountant", highlight: false },
  { label: "ACT-04 GM / Admin", highlight: false },
  { label: "ACT-05 Cloud APIs", highlight: true },
] as const;

const HOW_IT_WORKS_STEPS = [
  {
    number: "01",
    title: "Compassionate Intake",
    body: "Capture family contacts, deceased details, and R.A. 10173 privacy consent in minutes — at-need or linked to a pre-need plan.",
    badge: "R.A. 10173 Captured",
    badgeTone: "sky" as const,
  },
  {
    number: "02",
    title: "Permit & Chapel Lock",
    body: "Record P.D. 856 death certificate references, reserve an open chapel and licensed embalmer, and lock the selected casket SKU.",
    badge: "Auto Permit Gate",
    badgeTone: "light" as const,
  },
  {
    number: "03",
    title: "Family Portal & Updates",
    body: "Families receive automated Semaphore SMS and SendGrid email updates with viewing hours, memorial holds, and PayMongo checkout.",
    badge: "Semaphore & SendGrid",
    badgeTone: "light" as const,
  },
  {
    number: "04",
    title: "Receipts & Ledger Sync",
    body: "Issue 80mm thermal or PDF Official Receipts instantly while every installment and deposit reconciles directly into Xero.",
    badge: "Xero Reconciled",
    badgeTone: "green" as const,
  },
] as const;

export default function LandingPage() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-white text-[#0f172a]">
      <Navbar />

      <main className="flex flex-1 flex-col">
        {/* 1. HERO SECTION */}
        <section
          id="hero"
          className="relative w-full scroll-mt-[84px] overflow-hidden bg-gradient-to-b from-[#a0dbf3]/18 via-white to-white"
        >
          <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-[48px] px-6 py-[56px] md:px-12 lg:grid-cols-[1fr_608px] lg:gap-[56px] lg:py-[72px] xl:px-[96px]">
            {/* Left copy column */}
            <div className="flex flex-col items-start">
              <div className="inline-flex items-center gap-[8px] rounded-full border border-[#74d0ea]/80 bg-[#a0dbf3]/25 px-[14px] py-[5px]">
                <span
                  aria-hidden="true"
                  className="inline-block size-[7px] rounded-full bg-[#309a62]"
                />
                <span className="font-sans text-[12.5px] font-semibold text-[#062f58]">
                  Built for Modern Philippine Funeral Homes
                </span>
              </div>

              <h1 className="mt-[20px] max-w-[615px] font-serif text-[40px] font-semibold leading-[1.12] tracking-[-0.02em] text-[#062f58] sm:text-[50px] xl:text-[56px]">
                Care beyond a lifetime, calmly orchestrated.
              </h1>

              <p className="mt-[20px] max-w-[550px] font-sans text-[16.5px] font-normal leading-[1.65] text-[#475569]">
                EternaCare brings funeral arrangements, chapel availability,
                P.D. 856 compliance, pre-need ledgers, and compassionate family
                self-service into one quiet, dependable workspace.
              </p>

              <div className="mt-[28px] flex flex-wrap items-center gap-[12px]">
                <Link
                  href="/register"
                  className="inline-flex h-[46px] items-center justify-center rounded-[10px] bg-[#062f58] px-[24px] font-sans text-[15px] font-semibold text-white shadow-[0_10px_24px_rgba(6,47,88,0.18)] transition-colors hover:bg-[#0a5b91]"
                >
                  Start with EternaCare →
                </Link>
                <Link
                  href="/portal"
                  className="inline-flex h-[46px] items-center justify-center rounded-[10px] border border-[#0a5b91]/40 bg-[#a0dbf3]/20 px-[22px] font-sans text-[15px] font-semibold text-[#062f58] transition-colors hover:border-[#0a5b91] hover:bg-[#a0dbf3]/35"
                >
                  Explore Family Portal
                </Link>
                <Link
                  href="/login"
                  className="inline-flex h-[46px] items-center justify-center rounded-[10px] border border-[#062f58]/20 bg-white px-[20px] font-sans text-[14.5px] font-medium text-[#062f58] transition-colors hover:border-[#0a5b91] hover:text-[#0a5b91]"
                >
                  Sign in
                </Link>
              </div>

              {/* Instant Value Hook Bar */}
              <div className="mt-[26px] flex flex-wrap items-center gap-x-[20px] gap-y-[8px] rounded-[12px] border border-[#a0dbf3]/70 bg-white px-[16px] py-[11px] shadow-[0_6px_18px_rgba(6,47,88,0.04)]">
                <span className="inline-flex items-center gap-[7px] font-sans text-[12.5px] font-semibold text-[#062f58]">
                  <span className="inline-block size-[7px] rounded-full bg-[#309a62]" />
                  Live Mati Desk Demo Ready
                </span>
                <span className="font-sans text-[12.5px] text-[#475569]">
                  4 Chapels · 6 Memorial Items · PayMongo QR Ph
                </span>
              </div>

              <div className="mt-[28px] grid w-full max-w-[580px] grid-cols-1 gap-3 border-t border-[#a0dbf3]/60 pt-[20px] sm:grid-cols-3">
                {HERO_CHECKS.map((item) => (
                  <div key={item} className="flex items-start gap-[8px]">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 font-sans text-[14px] font-bold text-[#309a62]"
                    >
                      ✓
                    </span>
                    <span className="font-sans text-[13px] font-medium leading-[1.4] text-[#475569]">
                      {item}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right interactive live workspace preview */}
            <LandingHeroShowcase />
          </div>
        </section>

        {/* 2. SOCIAL PROOF */}
        <section className="w-full border-y border-[#a0dbf3]/50 bg-[#a0dbf3]/15 py-[40px]">
          <div className="mx-auto flex w-full max-w-[1440px] flex-col justify-between gap-[32px] px-6 md:px-12 lg:flex-row lg:items-center xl:px-[96px]">
            <div className="flex flex-col gap-[12px]">
              <p className="font-sans text-[12px] font-semibold tracking-[0.04em] text-[#0a5b91]">
                Trusted by dignified memorial homes &amp; partners
              </p>
              <div className="flex flex-wrap items-center gap-x-[12px] gap-y-[6px]">
                {PARTNERS.map((partner, idx) => (
                  <span
                    key={partner}
                    className="inline-flex items-center gap-[12px]"
                  >
                    <span className="font-serif text-[14.5px] font-semibold text-[#062f58] whitespace-nowrap">
                      {partner}
                    </span>
                    {idx < PARTNERS.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="font-serif text-[#74d0ea]"
                      >
                        ·
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-[20px] sm:gap-[32px]">
              {PROOF_METRICS.map((metric) => (
                <div
                  key={metric.label}
                  className="border-l-2 border-[#74d0ea] pl-[16px] sm:pl-[22px]"
                >
                  <p className="font-serif text-[26px] font-semibold leading-tight text-[#062f58] sm:text-[30px]">
                    {metric.value}
                  </p>
                  <p className="mt-[4px] max-w-[118px] font-sans text-[12px] leading-[1.35] text-[#475569]">
                    {metric.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. PROBLEM & STATEMENT */}
        <section
          id="why-eternacare"
          className="w-full scroll-mt-[84px] bg-white py-[96px]"
        >
          <div className="mx-auto flex w-full max-w-[1440px] flex-col px-6 md:px-12 xl:px-[96px]">
            <div className="flex items-center gap-[10px]">
              <span
                aria-hidden="true"
                className="inline-block h-[2px] w-[24px] bg-[#0a5b91]"
              />
              <span className="font-sans text-[13px] font-semibold text-[#0a5b91]">
                Problem &amp; Statement
              </span>
            </div>

            <h2 className="mt-[16px] max-w-[840px] font-serif text-[32px] font-semibold leading-[1.16] tracking-[-0.015em] text-[#062f58] sm:text-[42px]">
              Families need stillness — not paperwork delays or scheduling
              mistakes.
            </h2>

            <p className="mt-[16px] max-w-[600px] font-sans text-[16px] leading-[1.6] text-[#475569]">
              Behind every compassionate farewell sits fragile coordination:
              chapel rooms, licensed embalmers, statutory permits, casketing
              stock, and pre-need receipts.
            </p>

            <div className="mt-[48px] grid grid-cols-1 gap-[32px] lg:grid-cols-[510px_1fr] lg:gap-[48px]">
              {/* Left editorial photo & quote card */}
              <div className="flex flex-col overflow-hidden rounded-[20px] border border-[#a0dbf3]/70 bg-white shadow-[0_14px_36px_rgba(6,47,88,0.06)]">
                <div className="relative h-[280px] w-full sm:h-[320px]">
                  <Image
                    src="/images/gallery-flowers.png"
                    alt="White calla lilies and white memorial floral arrangement"
                    fill
                    loading="eager"
                    sizes="(max-width: 1024px) 100vw, 510px"
                    className="object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-center gap-[16px] border-t border-[#a0dbf3]/60 bg-[#a0dbf3]/15 p-[28px]">
                  <blockquote className="font-serif text-[18px] font-medium leading-[1.6] text-[#062f58]">
                    “When a family is grieving, our staff should be present at
                    their side — never searching three binders to confirm a
                    chapel slot or a pre-need balance.”
                  </blockquote>
                  <p className="font-sans text-[13px] font-medium text-[#0a5b91]">
                    Operations Director · MCC Funeral Corporation, Mati City
                  </p>
                </div>
              </div>

              {/* Right 4 operational friction cards */}
              <div className="flex flex-col justify-between gap-[16px]">
                {PROBLEM_CARDS.map((item) => (
                  <article
                    key={item.title}
                    className="flex flex-col gap-[10px] rounded-[16px] border border-[#a0dbf3]/70 bg-white p-[24px] transition-colors hover:border-[#74d0ea]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-sans text-[16.5px] font-semibold text-[#062f58]">
                        {item.title}
                      </h3>
                      <span
                        className={`inline-flex items-center gap-[6px] rounded-full border px-[11px] py-[3px] text-[12px] font-medium ${item.badgeStyle}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`inline-block size-[6px] rounded-full ${item.dotColor}`}
                        />
                        {item.badge}
                      </span>
                    </div>
                    <p className="font-sans text-[14.5px] leading-[1.6] text-[#475569]">
                      {item.body}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 4. SOLUTION / VALUE (Bento Architecture) */}
        <section
          id="platform"
          className="w-full scroll-mt-[84px] border-y border-[#a0dbf3]/45 bg-[#a0dbf3]/15 py-[96px]"
        >
          <div className="mx-auto flex w-full max-w-[1440px] flex-col px-6 md:px-12 xl:px-[96px]">
            <div className="flex items-center gap-[10px]">
              <span
                aria-hidden="true"
                className="inline-block h-[2px] w-[24px] bg-[#0a5b91]"
              />
              <span className="font-sans text-[13px] font-semibold text-[#0a5b91]">
                Solution &amp; Value
              </span>
            </div>

            <h2 className="mt-[16px] max-w-[800px] font-serif text-[32px] font-semibold leading-[1.16] tracking-[-0.015em] text-[#062f58] sm:text-[42px]">
              One serene platform uniting every staff role and every bereaved
              family.
            </h2>

            <p className="mt-[16px] max-w-[610px] font-sans text-[16px] leading-[1.6] text-[#475569]">
              Purpose-built around a clear 5-actor architecture — from bereaved
              families and funeral operations staff to accountants, general
              managers, and cloud gateways.
            </p>

            {/* Row 1: 724fr / 500fr */}
            <div className="mt-[48px] grid grid-cols-1 gap-[24px] lg:grid-cols-[1.44fr_1fr]">
              {/* Card 1 */}
              <article className="flex flex-col justify-between gap-[20px] rounded-[20px] border border-[#a0dbf3]/80 bg-white p-[28px] shadow-[0_12px_32px_rgba(6,47,88,0.06)]">
                <div>
                  <h3 className="font-serif text-[23px] font-semibold leading-[1.25] text-[#062f58]">
                    Conflict-Free Chapel, Crew &amp; Casket Locks
                  </h3>
                  <p className="mt-[10px] font-sans text-[14.5px] leading-[1.6] text-[#475569]">
                    Assign viewing chapels, DOH-licensed embalmers, hearses, and
                    memorial inventory with atomic stock locks. EternaCare
                    blocks overlapping bookings automatically and enforces P.D.
                    856 permit gates.
                  </p>
                </div>
                <div className="relative h-[220px] w-full overflow-hidden rounded-[14px] border border-[#a0dbf3]/50 sm:h-[240px]">
                  <Image
                    src="/images/gallery-chapel.png"
                    alt="Calm viewing sanctuary and chapel scheduling space"
                    fill
                    loading="eager"
                    sizes="(max-width: 1024px) 100vw, 662px"
                    className="object-cover object-bottom"
                  />
                </div>
              </article>

              {/* Card 2: Embedded Receipt & Xero Ledger Table */}
              <article className="flex flex-col justify-between gap-[20px] rounded-[20px] border border-[#a0dbf3]/80 bg-white p-[28px] shadow-[0_12px_32px_rgba(6,47,88,0.06)]">
                <div>
                  <h3 className="font-serif text-[23px] font-semibold leading-[1.25] text-[#062f58]">
                    Instant 80mm Receipts &amp; Xero Sync
                  </h3>
                  <p className="mt-[10px] font-sans text-[14.5px] leading-[1.6] text-[#475569]">
                    Accept walk-in cash, GCash, Maya, QR Ph, and cards with
                    automated PayMongo HMAC verification, Semaphore SMS
                    confirmations, and Xero accounting sync.
                  </p>
                </div>

                <div className="overflow-hidden rounded-[12px] border border-[#a0dbf3]/80 bg-white">
                  <div className="flex items-center justify-between bg-[#062f58] px-[16px] py-[10px] font-sans text-[11.5px] font-semibold text-[#a0dbf3]">
                    <span>Receipt / Payer</span>
                    <span>Amount &amp; Sync</span>
                  </div>

                  <div className="divide-y divide-[#a0dbf3]/45">
                    <div className="flex items-center justify-between gap-3 px-[16px] py-[12px]">
                      <div>
                        <p className="font-mono text-[12px] font-semibold text-[#062f58]">
                          EC-OR-2026-10482
                        </p>
                        <p className="font-sans text-[12.5px] text-[#475569]">
                          Maria Santos · Case EC-SVC-2026-0041
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-[4px]">
                        <span className="font-sans text-[13px] font-semibold text-[#062f58]">
                          ₱45,000.00
                        </span>
                        <span className="rounded-full bg-[#309a62]/15 px-[9px] py-[2px] font-sans text-[11px] font-semibold text-[#309a62]">
                          Xero synced
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 bg-[#a0dbf3]/10 px-[16px] py-[12px]">
                      <div>
                        <p className="font-mono text-[12px] font-semibold text-[#062f58]">
                          EC-OR-2026-10481
                        </p>
                        <p className="font-sans text-[12.5px] text-[#475569]">
                          Julieta Flores · Installment #8
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-[4px]">
                        <span className="font-sans text-[13px] font-semibold text-[#062f58]">
                          ₱2,500.00
                        </span>
                        <span className="rounded-full bg-[#0a5b91]/12 px-[9px] py-[2px] font-sans text-[11px] font-semibold text-[#0a5b91]">
                          PayMongo verified
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 px-[16px] py-[12px]">
                      <div>
                        <p className="font-mono text-[12px] font-semibold text-[#062f58]">
                          EC-SVC-2026-0043 · Villanueva
                        </p>
                        <p className="font-sans text-[12.5px] text-[#475569]">
                          P.D. 856 Certificate Pending
                        </p>
                      </div>
                      <span className="rounded-full border border-[#0a5b91]/40 bg-[#a0dbf3]/30 px-[9px] py-[2px] font-sans text-[11px] font-semibold text-[#062f58]">
                        Permit hold
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            </div>

            {/* Row 2: 2 Equal Cards */}
            <div className="mt-[24px] grid grid-cols-1 gap-[24px] lg:grid-cols-2">
              {/* Card 3: 5-Actor Governance */}
              <article className="flex flex-col justify-between gap-[18px] rounded-[20px] border border-[#a0dbf3]/80 bg-white p-[28px] shadow-[0_12px_32px_rgba(6,47,88,0.06)]">
                <div>
                  <h3 className="font-serif text-[23px] font-semibold leading-[1.25] text-[#062f58]">
                    Role-Based 5-Actor Governance
                  </h3>
                  <p className="mt-[10px] font-sans text-[14.5px] leading-[1.6] text-[#475569]">
                    Every team member sees only what their role requires —
                    safeguarding sensitive family data under R.A. 10173 while
                    keeping every handoff traceable.
                  </p>

                  <div className="mt-[18px] flex flex-wrap gap-[8px]">
                    {ACTORS.map((actor) => (
                      <span
                        key={actor.label}
                        className={`rounded-full px-[12px] py-[4px] font-sans text-[12px] font-semibold ${actor.highlight
                          ? "bg-[#062f58] text-white"
                          : "border border-[#74d0ea]/80 bg-[#a0dbf3]/20 text-[#062f58]"
                          }`}
                      >
                        {actor.label}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="relative h-[196px] w-full overflow-hidden rounded-[14px] border border-[#a0dbf3]/50">
                  <Image
                    src="/images/hero-bg.png"
                    alt="Warm memorial sanctuary candlelight and lilies"
                    fill
                    loading="eager"
                    sizes="(max-width: 1024px) 100vw, 550px"
                    className="object-cover object-right"
                  />
                </div>
              </article>

              {/* Card 4: Family Portal & Catalog */}
              <article className="flex flex-col justify-between gap-[18px] rounded-[20px] border border-[#a0dbf3]/80 bg-white p-[28px] shadow-[0_12px_32px_rgba(6,47,88,0.06)]">
                <div>
                  <h3 className="font-serif text-[23px] font-semibold leading-[1.25] text-[#062f58]">
                    Compassionate Family Portal &amp; Catalog
                  </h3>
                  <p className="mt-[10px] font-sans text-[14.5px] leading-[1.6] text-[#475569]">
                    Families browse transparent PHP packages, hold caskets or
                    urns at their own pace, track viewing milestones, and settle
                    R.A. 9829 installments online.
                  </p>

                  <div className="mt-[18px] flex flex-wrap gap-[8px]">
                    <span className="inline-flex items-center gap-[6px] rounded-full bg-[#309a62]/15 px-[12px] py-[4px] font-sans text-[12px] font-semibold text-[#309a62]">
                      <span
                        aria-hidden="true"
                        className="inline-block size-[6px] rounded-full bg-[#309a62]"
                      />
                      10 Caskets Available
                    </span>
                    <span className="inline-flex items-center gap-[6px] rounded-full border border-[#0a5b91]/40 bg-[#a0dbf3]/30 px-[12px] py-[4px] font-sans text-[12px] font-semibold text-[#062f58]">
                      <span
                        aria-hidden="true"
                        className="inline-block size-[6px] rounded-full bg-[#0a5b91]"
                      />
                      Low Stock Alert (1 Unit)
                    </span>
                    <span className="inline-flex items-center rounded-full border border-[#74d0ea]/80 bg-[#a0dbf3]/25 px-[12px] py-[4px] font-sans text-[12px] font-semibold text-[#062f58]">
                      80mm Receipt Ready
                    </span>
                  </div>
                </div>

                <div className="relative h-[196px] w-full overflow-hidden rounded-[14px] border border-[#a0dbf3]/50">
                  <Image
                    src="/images/gallery-candles.png"
                    alt="Glowing memorial candles and white flowers on remembrance table"
                    fill
                    loading="eager"
                    sizes="(max-width: 1024px) 100vw, 550px"
                    className="object-cover"
                  />
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* 5. HOW IT WORKS */}
        <section
          id="how-it-works"
          className="w-full scroll-mt-[84px] bg-white py-[96px]"
        >
          <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center px-6 md:px-12 xl:px-[96px]">
            <div className="flex items-center gap-[10px]">
              <span
                aria-hidden="true"
                className="inline-block h-[2px] w-[24px] bg-[#0a5b91]"
              />
              <span className="font-sans text-[13px] font-semibold text-[#0a5b91]">
                How It Works
              </span>
            </div>

            <h2 className="mt-[16px] max-w-[900px] text-center font-serif text-[32px] font-semibold leading-[1.16] tracking-[-0.015em] text-[#062f58] sm:text-[42px]">
              Four thoughtful steps from first call to final tribute.
            </h2>

            <p className="mt-[14px] max-w-[640px] text-center font-sans text-[16px] leading-[1.6] text-[#475569]">
              Every workflow keeps statutory compliance airtight in the
              background while keeping your team focused on families.
            </p>

            <div className="mt-[48px] grid w-full grid-cols-1 gap-[22px] sm:grid-cols-2 lg:grid-cols-4">
              {HOW_IT_WORKS_STEPS.map((step) => (
                <article
                  key={step.number}
                  className="flex flex-col justify-between rounded-[18px] border border-[#a0dbf3]/80 bg-white p-[24px] shadow-[0_10px_28px_rgba(6,47,88,0.05)]"
                >
                  <div>
                    <div className="inline-flex size-[44px] items-center justify-center rounded-[12px] bg-[#062f58] font-serif text-[16px] font-semibold text-white">
                      {step.number}
                    </div>
                    <h3 className="mt-[20px] font-serif text-[20px] font-semibold leading-[1.3] text-[#062f58]">
                      {step.title}
                    </h3>
                    <p className="mt-[10px] font-sans text-[14px] leading-[1.6] text-[#475569]">
                      {step.body}
                    </p>
                  </div>

                  <div className="mt-[22px]">
                    {step.badgeTone === "green" ? (
                      <span className="inline-flex items-center gap-[7px] rounded-full bg-[#309a62]/15 px-[12px] py-[4px] font-sans text-[12px] font-semibold text-[#309a62]">
                        <span
                          aria-hidden="true"
                          className="inline-block size-[6px] rounded-full bg-[#309a62]"
                        />
                        {step.badge}
                      </span>
                    ) : step.badgeTone === "sky" ? (
                      <span className="inline-flex items-center rounded-full border border-[#74d0ea] bg-[#a0dbf3]/20 px-[12px] py-[4px] font-sans text-[12px] font-semibold text-[#062f58]">
                        {step.badge}
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-[#a0dbf3]/25 px-[12px] py-[4px] font-sans text-[12px] font-semibold text-[#0a5b91]">
                        {step.badge}
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 6. FAQs */}
        <section
          id="faqs"
          className="w-full scroll-mt-[84px] border-t border-[#a0dbf3]/45 bg-[#a0dbf3]/12 py-[96px]"
        >
          <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-start gap-[48px] px-6 md:px-12 lg:grid-cols-[460px_1fr] lg:gap-[56px] xl:px-[96px]">
            <div className="flex flex-col items-start">
              <div className="flex items-center gap-[10px]">
                <span
                  aria-hidden="true"
                  className="inline-block h-[2px] w-[24px] bg-[#0a5b91]"
                />
                <span className="font-sans text-[13px] font-semibold text-[#0a5b91]">
                  Questions &amp; Clarity
                </span>
              </div>

              <h2 className="mt-[16px] font-serif text-[32px] font-semibold leading-[1.16] tracking-[-0.015em] text-[#062f58] sm:text-[42px]">
                Frequently asked questions.
              </h2>

              <p className="mt-[14px] font-sans text-[15.5px] leading-[1.6] text-[#475569]">
                Everything funeral directors, cashiers, and bereaved families
                ask before moving to EternaCare.
              </p>

              <div className="relative mt-[32px] h-[220px] w-full overflow-hidden rounded-[16px] border border-[#a0dbf3]/80 shadow-[0_12px_30px_rgba(6,47,88,0.08)]">
                <Image
                  src="/images/gallery-flowers.png"
                  alt="Quiet white lilies remembrance tribute"
                  fill
                  loading="eager"
                  sizes="(max-width: 1024px) 100vw, 460px"
                  className="object-cover"
                />
              </div>
            </div>

            <FaqAccordion />
          </div>
        </section>

        {/* 7. CTA SECTION */}
        <section className="w-full bg-white py-[96px]">
          <div className="mx-auto w-full max-w-[1440px] px-6 md:px-12 xl:px-[96px]">
            <div className="grid w-full grid-cols-1 overflow-hidden rounded-[24px] bg-[#062f58] shadow-[0_24px_60px_rgba(6,47,88,0.18)] lg:grid-cols-[1fr_528px]">
              <div className="flex flex-col items-start justify-center p-8 sm:p-[56px]">
                <div className="flex items-center gap-[10px]">
                  <span
                    aria-hidden="true"
                    className="inline-block h-[2px] w-[24px] bg-[#74d0ea]"
                  />
                  <span className="font-sans text-[13px] font-semibold text-[#74d0ea]">
                    Begin with Dignity
                  </span>
                </div>

                <h2 className="mt-[16px] max-w-[560px] font-serif text-[32px] font-semibold leading-[1.16] tracking-[-0.015em] text-white sm:text-[40px]">
                  Bring calm precision to every arrangement you serve.
                </h2>

                <p className="mt-[16px] max-w-[508px] font-sans text-[15.5px] leading-[1.65] text-[#a0dbf3]">
                  Set up your funeral home workspace or access your family
                  portal in minutes — backed by Philippine compliance safeguards
                  and 24/7 reliability.
                </p>

                <div className="mt-[30px] flex flex-wrap items-center gap-[14px]">
                  <Link
                    href="/register"
                    className="inline-flex h-[46px] items-center justify-center rounded-[10px] bg-white px-[26px] font-sans text-[15px] font-semibold text-[#062f58] transition-colors hover:bg-[#a0dbf3]"
                  >
                    Create your EternaCare account
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex h-[46px] items-center justify-center rounded-[10px] border border-[#74d0ea]/45 bg-white/10 px-[26px] font-sans text-[15px] font-semibold text-white transition-colors hover:bg-white/20"
                  >
                    Sign in
                  </Link>
                </div>
              </div>

              <div className="relative min-h-[260px] w-full lg:min-h-[416px]">
                <Image
                  src="/images/hero-bg.png"
                  alt="Warm candlelight and white lilies memorial tribute"
                  fill
                  loading="eager"
                  sizes="(max-width: 1024px) 100vw, 528px"
                  className="object-cover object-right"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#062f58] via-[#062f58]/20 to-transparent lg:bg-gradient-to-r lg:from-[#062f58] lg:via-[#062f58]/25 lg:to-transparent"
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 8. FOOTER */}
      <footer className="w-full bg-[#062f58] pb-[40px] pt-[68px] text-white">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col px-6 md:px-12 xl:px-[96px]">
          <div className="grid grid-cols-1 gap-[40px] border-b border-white/15 pb-[44px] sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.1fr]">
            <div className="flex flex-col items-start gap-[18px]">
              <EternaCareLogo variant="dark" />
              <p className="max-w-[290px] font-sans text-[13.5px] leading-[1.65] text-[#a0dbf3]/90">
                A calm, reliable Funeral Management System designed for
                compassionate operations, transparent family portals, and
                airtight compliance.
              </p>
            </div>

            <div className="flex flex-col gap-[10px]">
              <h3 className="mb-[6px] font-sans text-[13px] font-semibold tracking-[0.04em] text-[#74d0ea]">
                Platform
              </h3>
              <a
                href="#why-eternacare"
                className="font-sans text-[14px] text-white/80 transition-colors hover:text-[#74d0ea]"
              >
                Why EternaCare
              </a>
              <a
                href="#platform"
                className="font-sans text-[14px] text-white/80 transition-colors hover:text-[#74d0ea]"
              >
                Chapels &amp; Operations
              </a>
              <a
                href="#platform"
                className="font-sans text-[14px] text-white/80 transition-colors hover:text-[#74d0ea]"
              >
                Pre-Need &amp; Receipts
              </a>
              <a
                href="#how-it-works"
                className="font-sans text-[14px] text-white/80 transition-colors hover:text-[#74d0ea]"
              >
                How It Works
              </a>
            </div>

            <div className="flex flex-col gap-[10px]">
              <h3 className="mb-[6px] font-sans text-[13px] font-semibold tracking-[0.04em] text-[#74d0ea]">
                Portals
              </h3>
              <Link
                href="/login"
                className="font-sans text-[14px] text-white/80 transition-colors hover:text-[#74d0ea]"
              >
                Staff Log In
              </Link>
              <Link
                href="/portal"
                className="font-sans text-[14px] text-white/80 transition-colors hover:text-[#74d0ea]"
              >
                Family Portal Preview
              </Link>
              <Link
                href="/register"
                className="font-sans text-[14px] text-white/80 transition-colors hover:text-[#74d0ea]"
              >
                Register a Funeral Home
              </Link>
              <a
                href="#faqs"
                className="font-sans text-[14px] text-white/80 transition-colors hover:text-[#74d0ea]"
              >
                Support &amp; FAQs
              </a>
            </div>

            <div className="flex flex-col gap-[10px]">
              <h3 className="mb-[6px] font-sans text-[13px] font-semibold tracking-[0.04em] text-[#74d0ea]">
                Mati City Desk
              </h3>
              <p className="font-sans text-[14px] font-medium text-white">
                MCC Funeral Corporation
              </p>
              <p className="font-sans text-[14px] text-white/80">
                Menzi, Mati City, Davao Oriental
              </p>
              <a
                href="mailto:care@eternacare.ph"
                className="font-sans text-[14px] text-white/80 transition-colors hover:text-[#74d0ea]"
              >
                care@eternacare.ph
              </a>
              <a
                href="tel:+639170000000"
                className="font-sans text-[14px] text-white/80 transition-colors hover:text-[#74d0ea]"
              >
                24/7 Desk: +63 917 000 0000
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-[26px]">
            <p className="font-sans text-[13px] text-white/70">
              © 2026 EternaCare Funeral Management System. All rights reserved.
            </p>
            <div className="flex flex-wrap items-center gap-[10px]">
              <span className="rounded-full border border-[#74d0ea]/35 bg-white/[0.06] px-[12px] py-[4px] font-sans text-[11.5px] font-medium text-[#a0dbf3]">
                R.A. 10173 Privacy Protected
              </span>
              <span className="rounded-full border border-[#74d0ea]/35 bg-white/[0.06] px-[12px] py-[4px] font-sans text-[11.5px] font-medium text-[#a0dbf3]">
                P.D. 856 Compliant
              </span>
              <span className="rounded-full border border-[#74d0ea]/35 bg-white/[0.06] px-[12px] py-[4px] font-sans text-[11.5px] font-medium text-[#a0dbf3]">
                PayMongo PCI-DSS
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
