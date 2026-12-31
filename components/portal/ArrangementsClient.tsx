"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useDatabaseSync } from "@/lib/utils/client-sync";
import type {
  CustomerRecord,
  FuneralCaseRecord,
  NotificationRecord,
  ProductReservationRecord,
} from "@/types/domain";

export function ArrangementsClient() {
  const [cases, setCases] = useState<FuneralCaseRecord[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState<number | null>(null);
  const [reservations, setReservations] = useState<ProductReservationRecord[]>(
    []
  );
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [customer, setCustomer] = useState<CustomerRecord | null>(null);
  const [loading, setLoading] = useState(true);

  const loadArrangements = useCallback(async () => {
    try {
      const [meRes, casesRes, resvRes, notifRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/funeral-cases", { cache: "no-store" }),
        fetch("/api/reservations", { cache: "no-store" }),
        fetch("/api/notifications", { cache: "no-store" }),
      ]);
      if (meRes.ok) {
        const meJson = (await meRes.json()) as {
          customer: CustomerRecord | null;
        };
        setCustomer(meJson.customer);
      }
      if (casesRes.ok) {
        const cJson = (await casesRes.json()) as { cases: FuneralCaseRecord[] };
        const list = cJson.cases || [];
        setCases(list);
        if (list.length > 0) {
          setSelectedCaseId((prev) =>
            prev && list.some((c) => c.caseId === prev) ? prev : list[0].caseId
          );
        }
      }
      if (resvRes.ok) {
        const rJson = (await resvRes.json()) as {
          reservations: ProductReservationRecord[];
        };
        setReservations(rJson.reservations || []);
      }
      if (notifRes.ok) {
        const nJson = (await notifRes.json()) as {
          notifications: NotificationRecord[];
        };
        setNotifications(nJson.notifications || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadArrangements();
  }, [loadArrangements]);

  useDatabaseSync(loadArrangements);

  const activeCase =
    cases.find((c) => c.caseId === selectedCaseId) ?? cases[0] ?? null;

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-[28px] md:px-10">
        <div className="h-[110px] animate-pulse rounded-[18px] bg-[#a0dbf3]/20" />
        <div className="mt-4 h-[80px] animate-pulse rounded-[18px] bg-[#a0dbf3]/15" />
      </main>
    );
  }

  if (!activeCase) {
    return (
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-[48px] text-center md:px-10">
        <div className="mx-auto max-w-[540px] rounded-[20px] border border-[#a0dbf3] bg-white p-8 shadow-[0_8px_24px_rgba(6,47,88,0.05)]">
          <h1 className="font-serif text-[26px] font-semibold text-[#062f58]">
            No Active Funeral Arrangement Yet
          </h1>
          <p className="mt-2 font-sans text-[14.5px] leading-[1.6] text-[#475569]">
            Once our Mati City Operations Desk opens or converts an arrangement
            inquiry for your family, live 5-stage milestones and P.D. 856 status
            will appear here automatically.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/portal"
              className="inline-flex h-[42px] items-center justify-center rounded-[10px] bg-[#062f58] px-5 font-sans text-[14px] font-semibold text-white hover:bg-[#0a5b91]"
            >
              Request Arrangement
            </Link>
            <Link
              href="/portal/packages"
              className="inline-flex h-[42px] items-center justify-center rounded-[10px] border border-[#a0dbf3] px-5 font-sans text-[14px] font-semibold text-[#062f58]"
            >
              Compare Packages
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const caseReservations = reservations.filter(
    (r) => r.caseId === activeCase.caseId
  );
  const totalAddons = caseReservations.reduce(
    (s, r) => s + r.reservedPrice * r.quantity,
    0
  );
  const grandTotal = activeCase.totalContractAmount + totalAddons;

  return (
    <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-[28px] md:px-10">
      {/* Multi-Case Switcher if family has >1 case */}
      {cases.length > 1 && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="font-sans text-[12.5px] font-semibold text-[#475569]">
            Select Family Case:
          </span>
          {cases.map((fc) => (
            <button
              key={fc.caseId}
              type="button"
              onClick={() => setSelectedCaseId(fc.caseId)}
              className={`cursor-pointer rounded-full px-3.5 py-1 font-mono text-[12px] font-semibold transition-colors ${
                fc.caseId === activeCase.caseId
                  ? "bg-[#062f58] text-white"
                  : "border border-[#a0dbf3] bg-white text-[#062f58] hover:bg-[#a0dbf3]/20"
              }`}
            >
              {fc.caseNumber} · {fc.deceasedFullName}
            </button>
          ))}
        </div>
      )}

      {/* Case Header */}
      <section className="flex flex-col justify-between gap-4 rounded-[18px] border border-[#a0dbf3]/80 bg-white px-[26px] py-[20px] shadow-[0_8px_24px_rgba(6,47,88,0.05)] md:flex-row md:items-center">
        <div>
          <p className="font-mono text-[12px] font-semibold tracking-[0.04em] text-[#0a5b91]">
            Case No. {activeCase.caseNumber} · Stage:{" "}
            {activeCase.currentStage.replace(/_/g, " ")}
          </p>
          <h1 className="mt-1 font-serif text-[26px] font-semibold leading-[1.2] text-[#062f58] sm:text-[30px]">
            In Loving Memory of {activeCase.deceasedFullName}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-[18px]">
          <span
            className={`inline-flex items-center gap-[6px] rounded-full px-[12px] py-[5px] font-sans text-[12px] font-bold tracking-[0.04em] ${
              activeCase.pd856Verified
                ? "bg-[#309a62]/15 text-[#309a62]"
                : "bg-[#a0dbf3]/35 text-[#062f58]"
            }`}
          >
            <span
              aria-hidden="true"
              className={`inline-block size-[7px] rounded-full ${
                activeCase.pd856Verified ? "bg-[#309a62]" : "bg-[#0a5b91]"
              }`}
            />
            {activeCase.currentStage === "COMPLETED"
              ? "COMPLETED"
              : activeCase.pd856Verified
                ? "CONFIRMED"
                : "INTAKE HOLD"}
          </span>

          <div className="border-l border-[#a0dbf3]/60 pl-[18px] font-sans text-[13.5px] leading-[1.45]">
            <p className="font-semibold text-[#062f58]">
              Funeral Director: {activeCase.directorName || "Pending Assignment"}
            </p>
            <p className="text-[#475569]">Mati Desk: +63 917 000 0000</p>
          </div>
        </div>
      </section>

      {/* 5-Step Progress Stepper Driven by MySQL funeral_case_milestones */}
      <section
        aria-label="Arrangement progress"
        className="mt-[16px] rounded-[18px] border border-[#a0dbf3]/80 bg-white px-[24px] py-[18px] shadow-[0_6px_20px_rgba(6,47,88,0.04)]"
      >
        <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {(activeCase.milestones || []).map((stage) => {
            const state =
              stage.status === "DONE"
                ? "done"
                : stage.status === "ACTIVE"
                  ? "active"
                  : "upcoming";
            return (
              <li key={stage.stepOrder} className="flex items-center gap-[10px]">
                <span
                  aria-hidden="true"
                  className={`inline-flex size-[30px] shrink-0 items-center justify-center rounded-full font-sans text-[13px] font-bold ${
                    state === "done"
                      ? "bg-[#309a62] text-white"
                      : state === "active"
                        ? "bg-[#062f58] text-white ring-4 ring-[#74d0ea]/45"
                        : "border border-[#a0dbf3] bg-[#a0dbf3]/20 text-[#0a5b91]"
                  }`}
                >
                  {state === "done" ? "✓" : stage.stepOrder}
                </span>
                <div className="min-w-0 leading-tight">
                  <p
                    className={`truncate font-sans text-[13.5px] font-semibold ${
                      state === "upcoming" ? "text-[#475569]" : "text-[#062f58]"
                    }`}
                  >
                    {stage.stageTitle}
                  </p>
                  <p
                    className={`mt-0.5 font-sans text-[11.5px] font-medium ${
                      state === "done"
                        ? "text-[#309a62]"
                        : state === "active"
                          ? "text-[#0a5b91]"
                          : "text-[#64748b]"
                    }`}
                  >
                    {stage.status}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* 2-Column Detail Grid */}
      <div className="mt-[18px] grid grid-cols-1 gap-[20px] lg:grid-cols-[1.42fr_1fr]">
        {/* Left Column */}
        <div className="flex flex-col gap-[18px]">
          <section className="overflow-hidden rounded-[18px] border border-[#a0dbf3]/80 bg-white shadow-[0_8px_24px_rgba(6,47,88,0.05)]">
            <div className="relative h-[136px] w-full">
              <Image
                src="/images/gallery-chapel.png"
                alt="Chapel viewing sanctuary at Menzi Complex"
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
                  {activeCase.chapelName
                    ? activeCase.chapelName.split("—")[0].trim()
                    : "Pending Chapel"}
                </span>
              </div>
            </div>

            <div className="divide-y divide-[#a0dbf3]/40 px-[24px] py-[8px] font-sans text-[14px]">
              <div className="flex flex-wrap items-center justify-between gap-2 py-[11px]">
                <span className="text-[#475569]">Viewing chapel</span>
                <span className="font-semibold text-[#062f58]">
                  {activeCase.chapelName || "Pending P.D. 856 / Assignment"}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-[11px]">
                <span className="text-[#475569]">Viewing window</span>
                <span className="font-semibold text-[#062f58]">
                  {activeCase.viewingStart && activeCase.viewingEnd
                    ? `${activeCase.viewingStart} – ${activeCase.viewingEnd}`
                    : "To be scheduled"}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-[11px]">
                <span className="text-[#475569]">Licensed embalmer</span>
                <span className="font-semibold text-[#062f58]">
                  {activeCase.embalmerName
                    ? `${activeCase.embalmerName} (${activeCase.embalmerLicense})`
                    : "Pending Assignment"}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-[11px]">
                <span className="text-[#475569]">Ceremonial hearse driver</span>
                <span className="font-semibold text-[#062f58]">
                  {activeCase.driverName || "Pending Assignment"}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-[11px]">
                <span className="text-[#475569]">Scheduled interment</span>
                <span className="font-semibold text-[#062f58]">
                  {activeCase.intermentDatetime || "To be confirmed"}
                </span>
              </div>
            </div>
          </section>

          {/* Selected Package & Reserved Memorial Items */}
          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-[24px] shadow-[0_8px_24px_rgba(6,47,88,0.05)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
                Selected Package &amp; Reserved Memorials
              </h2>
              <Link
                href="/portal/catalog"
                className="font-sans text-[13px] font-semibold text-[#0a5b91] hover:underline"
              >
                Reserve add-ons →
              </Link>
            </div>

            {caseReservations.map((resv) => (
              <div
                key={resv.reservationId}
                className="mt-[14px] flex items-center gap-4 rounded-[12px] border border-[#a0dbf3]/70 bg-[#a0dbf3]/14 p-3"
              >
                <div className="relative h-[58px] w-[92px] shrink-0 overflow-hidden rounded-[8px] border border-[#a0dbf3]/70">
                  <Image
                    src={resv.imagePath}
                    alt={resv.productName}
                    fill
                    loading="eager"
                    sizes="92px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-sans text-[14px] font-semibold text-[#062f58]">
                    {resv.productName} · {resv.sku} (×{resv.quantity})
                  </p>
                  <p className="font-sans text-[12.5px] text-[#475569]">
                    {resv.reservationCode}
                    {resv.inscriptionNotes ? ` · “${resv.inscriptionNotes}”` : ""}
                  </p>
                </div>
                <span className="hidden rounded-full bg-[#309a62]/15 px-2.5 py-0.5 font-sans text-[11.5px] font-semibold text-[#309a62] sm:inline-flex">
                  {resv.status}
                </span>
              </div>
            ))}

            <div className="mt-[14px] divide-y divide-[#a0dbf3]/40 font-sans text-[14px]">
              <div className="flex flex-wrap items-center justify-between gap-2 py-[10px]">
                <span className="text-[#475569]">{activeCase.packageName}</span>
                <span className="font-semibold text-[#062f58]">
                  ₱
                  {activeCase.totalContractAmount.toLocaleString("en-PH", {
                    minimumFractionDigits: 2,
                  })}
                </span>
              </div>
              {caseReservations.map((r) => (
                <div
                  key={r.reservationId}
                  className="flex flex-wrap items-center justify-between gap-2 py-[10px]"
                >
                  <span className="text-[#475569]">
                    Reserved {r.productName} ({r.sku})
                  </span>
                  <span className="font-medium text-[#062f58]">
                    ₱
                    {(r.reservedPrice * r.quantity).toLocaleString("en-PH", {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-[12px] flex items-center justify-between border-t border-[#74d0ea]/70 pt-[14px]">
              <span className="font-sans text-[15px] font-semibold text-[#062f58]">
                Total Estimated Case Value
              </span>
              <span className="font-serif text-[22px] font-semibold text-[#062f58]">
                ₱
                {grandTotal.toLocaleString("en-PH", {
                  minimumFractionDigits: 2,
                })}
              </span>
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-[18px]">
          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-[24px] shadow-[0_8px_24px_rgba(6,47,88,0.05)]">
            <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
              Compliance &amp; Documents
            </h2>

            <div className="mt-[16px] flex flex-col gap-[14px] font-sans text-[14px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[#475569]">R.A. 10173 privacy consent</span>
                <span className="font-semibold text-[#062f58]">
                  {customer?.dpaConsentAt || activeCase.createdAt}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[#475569]">
                  P.D. 856 death certificate ref.
                </span>
                {activeCase.pd856Verified ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#309a62]/15 px-[11px] py-[3px] font-mono text-[12px] font-semibold text-[#309a62]">
                    Verified · {activeCase.deathCertRef}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#a0dbf3]/35 px-[11px] py-[3px] font-mono text-[12px] font-semibold text-[#062f58]">
                    Pending Permit Verification
                  </span>
                )}
              </div>
            </div>

            <div className="mt-[16px] rounded-[12px] border border-[#74d0ea]/70 bg-[#a0dbf3]/20 px-[14px] py-[11px] font-sans text-[12.5px] leading-[1.55] text-[#062f58]">
              Under Presidential Decree No. 856 (Sanitation Code), embalming and
              chapel viewing proceed immediately once the death certificate is
              verified by our Mati City funeral director.
            </div>
          </section>

          <section className="flex-1 rounded-[18px] border border-[#a0dbf3]/80 bg-white p-[24px] shadow-[0_8px_24px_rgba(6,47,88,0.05)]">
            <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
              Recent Notification Dispatches
            </h2>
            <p className="mt-[4px] font-sans text-[12.5px] font-medium text-[#0a5b91]">
              Live MySQL Notification Log ({activeCase.customerMobile})
            </p>

            <ul className="mt-[18px] flex flex-col gap-[14px]">
              {notifications.slice(0, 5).map((entry) => (
                <li
                  key={entry.notificationId}
                  className="flex items-start gap-[12px]"
                >
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 inline-block size-[9px] shrink-0 rounded-full ${
                      entry.channel === "SMS" ? "bg-[#309a62]" : "bg-[#0a5b91]"
                    }`}
                  />
                  <div className="leading-snug">
                    <p className="font-sans text-[14px] font-semibold text-[#062f58]">
                      {entry.subject}
                    </p>
                    <p className="mt-0.5 font-sans text-[12px] text-[#475569]">
                      {entry.channel} ({entry.deliveryStatus}) ·{" "}
                      {entry.createdAt}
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
