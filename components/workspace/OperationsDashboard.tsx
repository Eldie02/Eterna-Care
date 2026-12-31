"use client";

import Image from "next/image";
import { FormEvent, useMemo, useState } from "react";
import { CATALOG_PRODUCTS } from "@/lib/portal-data";
import {
  INITIAL_CHAPELS,
  INITIAL_FUNERAL_CASES,
  INITIAL_PERSONNEL,
  formatPhp,
  type ChapelFacility,
  type FuneralCase,
} from "@/lib/workspace-data";

type OpsTab = "cases" | "scheduler" | "inventory";

export function OperationsDashboard() {
  const [activeTab, setActiveTab] = useState<OpsTab>("cases");
  const [cases, setCases] = useState<FuneralCase[]>([...INITIAL_FUNERAL_CASES]);
  const [caseFilter, setCaseFilter] = useState<"all" | "hold" | "viewing">("all");
  const [chapels, setChapels] = useState<ChapelFacility[]>([...INITIAL_CHAPELS]);
  const [stockMap, setStockMap] = useState<Record<string, number>>(() =>
    Object.fromEntries(CATALOG_PRODUCTS.map((p) => [p.sku, p.stock]))
  );
  const [restockSent, setRestockSent] = useState<Record<string, boolean>>({});
  const [banner, setBanner] = useState<{
    tone: "success" | "conflict";
    text: string;
  } | null>(null);

  // Conflict-free chapel booking simulator state
  const [selectedCaseId, setSelectedCaseId] = useState("EC-SVC-2026-0043");
  const [selectedChapelId, setSelectedChapelId] = useState("CHAP-A");

  // New intake modal state
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [newDeceased, setNewDeceased] = useState("");
  const [newFamily, setNewFamily] = useState("");
  const [newPackage, setNewPackage] = useState("Heritage Memorial Package");

  const filteredCases = useMemo(() => {
    if (caseFilter === "hold") return cases.filter((c) => !c.pd856Verified);
    if (caseFilter === "viewing")
      return cases.filter((c) => c.stage === "Chapel Viewing");
    return cases;
  }, [cases, caseFilter]);

  const permitsCleared = cases.filter((c) => c.pd856Verified).length;
  const occupiedChapels = chapels.filter((ch) => ch.status !== "Available").length;
  const lowStockCount = Object.values(stockMap).filter((qty) => qty <= 1).length;

  function handleVerifyPermit(caseId: string) {
    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              pd856Verified: true,
              stage: "Embalming",
              viewingWindow: "Ready for Chapel Assignment",
            }
          : c
      )
    );
    setBanner({
      tone: "success",
      text: `P.D. 856 Sanitary Permit verified for ${caseId}. Chapel scheduling gate is now unlocked.`,
    });
  }

  function handleAttemptBooking(e: FormEvent) {
    e.preventDefault();
    const targetChapel = chapels.find((ch) => ch.id === selectedChapelId);
    const targetCase = cases.find((c) => c.id === selectedCaseId);
    if (!targetChapel || !targetCase) return;

    if (!targetCase.pd856Verified) {
      setBanner({
        tone: "conflict",
        text: `P.D. 856 Permit Gate Blocked: Verify sanitary permit for ${targetCase.id} (${targetCase.deceasedName}) before assigning ${targetChapel.name}.`,
      });
      return;
    }

    if (targetChapel.status !== "Available") {
      setBanner({
        tone: "conflict",
        text: `Double-Booking Prevented (409 Conflict): ${targetChapel.name} is already ${targetChapel.status.toLowerCase()} for ${targetChapel.assignedFamily} (${targetChapel.scheduleSlot}). Choose Chapel C instead.`,
      });
      return;
    }

    setChapels((prev) =>
      prev.map((ch) =>
        ch.id === targetChapel.id
          ? {
              ...ch,
              status: "Reserved",
              assignedCaseId: targetCase.id,
              assignedFamily: `${targetCase.familyRep.split(" ").pop()} Family`,
              scheduleSlot: "31 Dec, 10:00 – 03 Jan, 14:00",
            }
          : ch
      )
    );
    setCases((prev) =>
      prev.map((c) =>
        c.id === targetCase.id
          ? {
              ...c,
              chapel: targetChapel.name.split(" (")[0],
              stage: "Chapel Viewing",
              viewingWindow: "31 Dec 2026 – 03 Jan 2027",
            }
          : c
      )
    );
    setBanner({
      tone: "success",
      text: `Atomic Chapel Lock Confirmed: ${targetChapel.name} assigned to ${targetCase.id} (${targetCase.deceasedName}). Semaphore SMS notification queued.`,
    });
  }

  function handleAdjustStock(sku: string, delta: number) {
    setStockMap((prev) => ({
      ...prev,
      [sku]: Math.max(0, (prev[sku] ?? 0) + delta),
    }));
  }

  function handleRegisterIntake(e: FormEvent) {
    e.preventDefault();
    if (!newDeceased.trim() || !newFamily.trim()) return;
    const nextNum = 41 + cases.length;
    const newCase: FuneralCase = {
      id: `EC-SVC-2026-00${nextNum}`,
      deceasedName: newDeceased.trim(),
      familyRep: newFamily.trim(),
      contactNo: "+63 917 610 2201",
      packageName: newPackage,
      packageAmount:
        newPackage.includes("Executive")
          ? 145000
          : newPackage.includes("Heritage")
            ? 85000
            : 45000,
      chapel: "Unassigned (Permit Hold)",
      director: "A. Villaruel",
      embalmer: "J. Catacutan (DOH-0589)",
      pd856Verified: false,
      stage: "Intake",
      viewingWindow: "Pending P.D. 856 Clearance",
      casketSku: "CSK-MAH-01",
    };
    setCases((prev) => [newCase, ...prev]);
    setNewDeceased("");
    setNewFamily("");
    setIntakeOpen(false);
    setBanner({
      tone: "success",
      text: `New intake case ${newCase.id} registered for ${newCase.deceasedName}. Verify P.D. 856 permit to unlock chapel assignment.`,
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {/* KPI Summary Strip */}
      <section aria-label="Operations key metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5 shadow-[0_6px_20px_rgba(6,47,88,0.04)]">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">
            ACTIVE FUNERAL CASES
          </p>
          <p className="mt-2 font-serif text-[32px] font-semibold leading-none tabular-nums text-[#062f58]">
            {cases.length}
          </p>
          <p className="mt-2 font-sans text-[12.5px] text-[#475569]">
            Menzi Complex · Live intake &amp; viewing
          </p>
        </div>

        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5 shadow-[0_6px_20px_rgba(6,47,88,0.04)]">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">
            CHAPEL UTILIZATION
          </p>
          <p className="mt-2 font-serif text-[32px] font-semibold leading-none tabular-nums text-[#062f58]">
            {occupiedChapels} / {chapels.length}
          </p>
          <p className="mt-2 font-sans text-[12.5px] font-medium text-[#309a62]">
            {chapels.length - occupiedChapels} chapel open · 0 double-bookings
          </p>
        </div>

        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5 shadow-[0_6px_20px_rgba(6,47,88,0.04)]">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">
            P.D. 856 PERMIT GATE
          </p>
          <p className="mt-2 font-serif text-[32px] font-semibold leading-none tabular-nums text-[#062f58]">
            {permitsCleared} / {cases.length}
          </p>
          <p className="mt-2 font-sans text-[12.5px] text-[#475569]">
            {cases.length - permitsCleared === 0
              ? "All active cases cleared"
              : `${cases.length - permitsCleared} case awaiting sanitary clearance`}
          </p>
        </div>

        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5 shadow-[0_6px_20px_rgba(6,47,88,0.04)]">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">
            LOW-STOCK ALERTS
          </p>
          <p className="mt-2 font-serif text-[32px] font-semibold leading-none tabular-nums text-[#062f58]">
            {lowStockCount}
          </p>
          <p className="mt-2 font-sans text-[12.5px] text-[#0a5b91]">
            SKUs at reorder threshold (≤ 1 unit)
          </p>
        </div>
      </section>

      {/* Workspace Tabs + Primary Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Funeral operations modules"
          className="inline-flex flex-wrap gap-1.5 rounded-[12px] border border-[#a0dbf3]/85 bg-white p-1.5"
        >
          {(
            [
              { id: "cases", label: "Active Cases & P.D. 856" },
              { id: "scheduler", label: "Chapel & Crew Scheduler" },
              { id: "inventory", label: "Memorial Inventory Locks" },
            ] as const
          ).map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`cursor-pointer rounded-[9px] px-4 py-2 font-sans text-[13.5px] font-semibold transition-colors ${
                  selected
                    ? "bg-[#062f58] text-white"
                    : "text-[#475569] hover:bg-[#a0dbf3]/20 hover:text-[#062f58]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setIntakeOpen(true)}
          className="inline-flex h-[42px] cursor-pointer items-center gap-2 rounded-[10px] bg-[#062f58] px-4 font-sans text-[13.5px] font-semibold text-white transition-colors hover:bg-[#0a5b91]"
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14" />
            <path d="M12 5v14" />
          </svg>
          Register New Case
        </button>
      </div>

      {/* Live Status / Conflict Banner */}
      {banner && (
        <div
          role="status"
          className={`flex items-start justify-between gap-3 rounded-[14px] border px-4 py-3 font-sans text-[13.5px] leading-[1.5] ${
            banner.tone === "success"
              ? "border-[#309a62]/45 bg-[#309a62]/10 text-[#062f58]"
              : "border-[#0a5b91] bg-[#a0dbf3]/25 text-[#062f58]"
          }`}
        >
          <div className="flex items-start gap-2.5">
            <span
              aria-hidden="true"
              className={`mt-1.5 inline-block size-[8px] shrink-0 rounded-full ${
                banner.tone === "success" ? "bg-[#309a62]" : "bg-[#062f58]"
              }`}
            />
            <p className="font-medium">{banner.text}</p>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="shrink-0 cursor-pointer font-sans text-[12px] font-semibold text-[#0a5b91] hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: Active Cases & P.D. 856 Gate */}
      {activeTab === "cases" && (
        <section className="overflow-hidden rounded-[18px] border border-[#a0dbf3]/80 bg-white shadow-[0_8px_24px_rgba(6,47,88,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#a0dbf3]/60 px-6 py-4">
            <div>
              <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
                Active Arrangement &amp; Permit Compliance Queue
              </h2>
              <p className="font-sans text-[13px] text-[#475569]">
                P.D. 856 sanitary &amp; death certificate verification is enforced before chapel lock release.
              </p>
            </div>
            <div className="flex gap-1.5">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "hold", label: "Permit Hold" },
                  { id: "viewing", label: "In Viewing" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCaseFilter(f.id)}
                  className={`cursor-pointer rounded-full px-3 py-1 font-sans text-[12px] font-semibold transition-colors ${
                    caseFilter === f.id
                      ? "bg-[#0a5b91] text-white"
                      : "bg-[#a0dbf3]/20 text-[#062f58] hover:bg-[#a0dbf3]/35"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left font-sans text-[13.5px]">
              <thead>
                <tr className="border-b border-[#a0dbf3]/60 bg-[#a0dbf3]/15 text-[11.5px] font-semibold tracking-[0.04em] text-[#062f58]">
                  <th scope="col" className="px-5 py-3">CASE ID</th>
                  <th scope="col" className="px-4 py-3">DECEASED &amp; FAMILY REP</th>
                  <th scope="col" className="px-4 py-3">PACKAGE / CASKET</th>
                  <th scope="col" className="px-4 py-3">CHAPEL &amp; WINDOW</th>
                  <th scope="col" className="px-4 py-3">P.D. 856 GATE</th>
                  <th scope="col" className="px-5 py-3 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#a0dbf3]/45">
                {filteredCases.map((c) => (
                  <tr key={c.id} className="hover:bg-[#a0dbf3]/10">
                    <td className="px-5 py-3.5 font-mono text-[12.5px] font-semibold text-[#0a5b91]">
                      {c.id}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#062f58]">{c.deceasedName}</p>
                      <p className="text-[12px] text-[#475569]">
                        {c.familyRep} · {c.contactNo}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[#062f58]">{c.packageName}</p>
                      <p className="font-mono text-[11.5px] text-[#475569]">
                        {c.casketSku} · {formatPhp(c.packageAmount)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[#062f58]">{c.chapel}</p>
                      <p className="text-[12px] text-[#475569]">{c.viewingWindow}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      {c.pd856Verified ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#309a62]/45 bg-[#309a62]/12 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#062f58]">
                          <span className="size-[6px] rounded-full bg-[#309a62]" />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0a5b91]/40 bg-[#a0dbf3]/30 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#062f58]">
                          <span className="size-[6px] rounded-full bg-[#0a5b91]" />
                          Permit Hold
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {!c.pd856Verified ? (
                        <button
                          type="button"
                          onClick={() => handleVerifyPermit(c.id)}
                          className="cursor-pointer rounded-[8px] bg-[#309a62] px-3 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#062f58]"
                        >
                          Verify P.D. 856
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCaseId(c.id);
                            setActiveTab("scheduler");
                          }}
                          className="cursor-pointer rounded-[8px] border border-[#a0dbf3] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#062f58] transition-colors hover:border-[#0a5b91] hover:bg-[#a0dbf3]/20"
                        >
                          Schedule →
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: Chapel & Crew Conflict-Free Scheduler */}
      {activeTab === "scheduler" && (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.5fr_1fr]">
            {/* Chapel Status Grid */}
            <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-6 shadow-[0_8px_24px_rgba(6,47,88,0.04)]">
              <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
                Mati City Chapel Availability Matrix
              </h2>
              <p className="mt-1 font-sans text-[13px] text-[#475569]">
                Atomic row locks prevent overlapping chapel reservations across shifts.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {chapels.map((ch) => {
                  const isOpen = ch.status === "Available";
                  return (
                    <div
                      key={ch.id}
                      className={`rounded-[14px] border p-4 ${
                        isOpen
                          ? "border-[#309a62]/50 bg-[#309a62]/8"
                          : "border-[#a0dbf3]/80 bg-[#a0dbf3]/12"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-sans text-[14.5px] font-semibold text-[#062f58]">
                            {ch.name}
                          </p>
                          <p className="font-sans text-[12px] text-[#475569]">
                            Capacity {ch.capacity} guests · {formatPhp(ch.dailyRate)}/day
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-sans text-[11px] font-semibold ${
                            isOpen
                              ? "bg-[#309a62] text-white"
                              : "bg-[#062f58] text-white"
                          }`}
                        >
                          {ch.status}
                        </span>
                      </div>
                      <p className="mt-3 font-sans text-[12.5px] font-medium text-[#0a5b91]">
                        {ch.assignedFamily
                          ? `${ch.assignedFamily} (${ch.assignedCaseId})`
                          : "Ready for immediate assignment"}
                      </p>
                      <p className="mt-0.5 font-mono text-[11.5px] text-[#475569]">
                        {ch.scheduleSlot}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Conflict-Free Chapel Assignment Test Form */}
            <section className="rounded-[18px] border border-[#0a5b91]/35 bg-[#062f58] p-6 text-white shadow-[0_12px_30px_rgba(6,47,88,0.16)]">
              <span className="inline-flex rounded-full bg-[#0a5b91] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#74d0ea]">
                CONFLICT-FREE LOCK ENGINE
              </span>
              <h2 className="mt-2 font-serif text-[20px] font-semibold text-white">
                Assign Chapel Slot
              </h2>
              <p className="mt-1 font-sans text-[13px] leading-[1.55] text-[#a0dbf3]">
                Try assigning an occupied chapel (e.g., Chapel A) to see the live double-booking lock, or select Chapel C to confirm cleanly.
              </p>

              <form onSubmit={handleAttemptBooking} className="mt-4 flex flex-col gap-3.5">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="sched-case" className="font-sans text-[12.5px] font-semibold text-[#a0dbf3]">
                    Select Active Case
                  </label>
                  <select
                    id="sched-case"
                    value={selectedCaseId}
                    onChange={(e) => setSelectedCaseId(e.target.value)}
                    className="h-[42px] rounded-[10px] border border-[#74d0ea]/45 bg-white px-3 font-sans text-[13.5px] text-[#062f58]"
                  >
                    {cases.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.id} — {c.deceasedName} {c.pd856Verified ? "(Cleared)" : "(Permit Hold)"}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="sched-chapel" className="font-sans text-[12.5px] font-semibold text-[#a0dbf3]">
                    Target Chapel Facility
                  </label>
                  <select
                    id="sched-chapel"
                    value={selectedChapelId}
                    onChange={(e) => setSelectedChapelId(e.target.value)}
                    className="h-[42px] rounded-[10px] border border-[#74d0ea]/45 bg-white px-3 font-sans text-[13.5px] text-[#062f58]"
                  >
                    {chapels.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.name} — {ch.status}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  className="mt-1 inline-flex h-[44px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#74d0ea] px-4 font-sans text-[14px] font-semibold text-[#062f58] transition-colors hover:bg-white"
                >
                  Validate &amp; Lock Chapel Slot
                </button>
              </form>
            </section>
          </div>

          {/* Licensed Crew & Hearse Roster */}
          <section className="overflow-hidden rounded-[18px] border border-[#a0dbf3]/80 bg-white shadow-[0_8px_24px_rgba(6,47,88,0.04)]">
            <div className="border-b border-[#a0dbf3]/60 px-6 py-4">
              <h2 className="font-serif text-[19px] font-semibold text-[#062f58]">
                Licensed Personnel &amp; Hearse Dispatch Roster
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left font-sans text-[13.5px]">
                <thead>
                  <tr className="border-b border-[#a0dbf3]/60 bg-[#a0dbf3]/15 text-[11.5px] font-semibold text-[#062f58]">
                    <th scope="col" className="px-5 py-3">STAFF MEMBER</th>
                    <th scope="col" className="px-4 py-3">SPECIALTY ROLE</th>
                    <th scope="col" className="px-4 py-3">LICENSE / ID</th>
                    <th scope="col" className="px-4 py-3">ASSIGNMENT</th>
                    <th scope="col" className="px-5 py-3 text-right">STATUS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#a0dbf3]/45">
                  {INITIAL_PERSONNEL.map((p) => (
                    <tr key={p.id} className="hover:bg-[#a0dbf3]/10">
                      <td className="px-5 py-3 font-semibold text-[#062f58]">{p.name}</td>
                      <td className="px-4 py-3 text-[#475569]">{p.role}</td>
                      <td className="px-4 py-3 font-mono text-[12px] text-[#0a5b91]">{p.licenseNo}</td>
                      <td className="px-4 py-3 text-[#062f58]">{p.currentAssignment}</td>
                      <td className="px-5 py-3 text-right">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${
                            p.status === "Available"
                              ? "bg-[#309a62]/15 text-[#062f58] ring-1 ring-[#309a62]/45"
                              : "bg-[#a0dbf3]/30 text-[#062f58]"
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: Memorial Inventory & Stock Locks */}
      {activeTab === "inventory" && (
        <section className="overflow-hidden rounded-[18px] border border-[#a0dbf3]/80 bg-white shadow-[0_8px_24px_rgba(6,47,88,0.04)]">
          <div className="border-b border-[#a0dbf3]/60 px-6 py-4">
            <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
              Memorial Products &amp; Casket Stock Control
            </h2>
            <p className="font-sans text-[13px] text-[#475569]">
              Synchronized live with the Family Portal Memorial Catalog. Items at ≤ 1 unit flag for Purchase Order creation.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left font-sans text-[13.5px]">
              <thead>
                <tr className="border-b border-[#a0dbf3]/60 bg-[#a0dbf3]/15 text-[11.5px] font-semibold text-[#062f58]">
                  <th scope="col" className="px-5 py-3">PRODUCT</th>
                  <th scope="col" className="px-4 py-3">SKU</th>
                  <th scope="col" className="px-4 py-3">UNIT PRICE</th>
                  <th scope="col" className="px-4 py-3">ON-HAND QTY</th>
                  <th scope="col" className="px-4 py-3">STOCK HEALTH</th>
                  <th scope="col" className="px-5 py-3 text-right">RESTOCK</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#a0dbf3]/45">
                {CATALOG_PRODUCTS.map((item) => {
                  const qty = stockMap[item.sku] ?? item.stock;
                  const isLow = qty <= 1;
                  return (
                    <tr key={item.sku} className="hover:bg-[#a0dbf3]/10">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative size-[44px] shrink-0 overflow-hidden rounded-[8px] border border-[#a0dbf3]/70">
                            <Image
                              src={item.image}
                              alt={item.imageAlt}
                              fill
                              loading="eager"
                              sizes="44px"
                              className="object-cover"
                            />
                          </div>
                          <div>
                            <p className="font-semibold text-[#062f58]">{item.name}</p>
                            <p className="text-[12px] text-[#475569]">
                              {item.category} · {item.dimensions}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-[12px] font-semibold text-[#0a5b91]">
                        {item.sku}
                      </td>
                      <td className="px-4 py-3 font-semibold tabular-nums text-[#062f58]">
                        {item.priceFormatted}
                      </td>
                      <td className="px-4 py-3">
                        <div className="inline-flex items-center gap-2 rounded-[8px] border border-[#a0dbf3] bg-white px-2 py-1">
                          <button
                            type="button"
                            onClick={() => handleAdjustStock(item.sku, -1)}
                            aria-label={`Decrease stock for ${item.name}`}
                            className="inline-flex size-[22px] cursor-pointer items-center justify-center rounded bg-[#a0dbf3]/25 font-bold text-[#062f58] hover:bg-[#a0dbf3]/50"
                          >
                            −
                          </button>
                          <span className="min-w-[24px] text-center font-mono text-[13px] font-bold tabular-nums text-[#062f58]">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleAdjustStock(item.sku, 1)}
                            aria-label={`Increase stock for ${item.name}`}
                            className="inline-flex size-[22px] cursor-pointer items-center justify-center rounded bg-[#a0dbf3]/25 font-bold text-[#062f58] hover:bg-[#a0dbf3]/50"
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {isLow ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#062f58] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#74d0ea]">
                            Low Stock Alert
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#309a62]/45 bg-[#309a62]/12 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#062f58]">
                            <span className="size-[6px] rounded-full bg-[#309a62]" />
                            Healthy
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right">
                        {restockSent[item.sku] ? (
                          <span className="font-sans text-[12px] font-semibold text-[#309a62]">
                            PR Sent to GM ✓
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setRestockSent((prev) => ({ ...prev, [item.sku]: true }));
                              setBanner({
                                tone: "success",
                                text: `Purchase Request raised for ${item.name} (${item.sku}) and routed to General Manager (ACT-04) for PO approval.`,
                              });
                            }}
                            className="cursor-pointer rounded-[8px] border border-[#0a5b91]/35 bg-white px-3 py-1.5 text-[12px] font-semibold text-[#062f58] transition-colors hover:bg-[#062f58] hover:text-white"
                          >
                            Request Restock
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* New Intake Modal */}
      {intakeOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="intake-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#062f58]/55 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIntakeOpen(false);
          }}
        >
          <div className="w-full max-w-[460px] rounded-[20px] border border-[#a0dbf3] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="intake-modal-title" className="font-serif text-[22px] font-semibold text-[#062f58]">
                  Register Funeral Intake Case
                </h2>
                <p className="mt-0.5 font-sans text-[13px] text-[#475569]">
                  Creates a new deceased record with P.D. 856 permit hold.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIntakeOpen(false)}
                aria-label="Close intake modal"
                className="cursor-pointer rounded-lg p-1.5 text-[#475569] hover:bg-[#a0dbf3]/20 hover:text-[#062f58]"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleRegisterIntake} className="mt-4 flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label htmlFor="intake-deceased" className="font-sans text-[13px] font-semibold text-[#062f58]">
                  Deceased Full Name
                </label>
                <input
                  id="intake-deceased"
                  required
                  value={newDeceased}
                  onChange={(e) => setNewDeceased(e.target.value)}
                  placeholder="e.g., Eduardo Navarro"
                  className="h-[42px] rounded-[10px] border border-[#a0dbf3] px-3 font-sans text-[14px] text-[#062f58] focus:border-[#0a5b91] focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="intake-family" className="font-sans text-[13px] font-semibold text-[#062f58]">
                  Family Representative
                </label>
                <input
                  id="intake-family"
                  required
                  value={newFamily}
                  onChange={(e) => setNewFamily(e.target.value)}
                  placeholder="e.g., Clarita Navarro"
                  className="h-[42px] rounded-[10px] border border-[#a0dbf3] px-3 font-sans text-[14px] text-[#062f58] focus:border-[#0a5b91] focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="intake-pkg" className="font-sans text-[13px] font-semibold text-[#062f58]">
                  Selected Service Package
                </label>
                <select
                  id="intake-pkg"
                  value={newPackage}
                  onChange={(e) => setNewPackage(e.target.value)}
                  className="h-[42px] rounded-[10px] border border-[#a0dbf3] bg-white px-3 font-sans text-[14px] text-[#062f58]"
                >
                  <option>Standard Dignity Package</option>
                  <option>Heritage Memorial Package</option>
                  <option>Memorial Executive Package</option>
                </select>
              </div>
              <div className="mt-2 flex gap-2.5">
                <button
                  type="submit"
                  className="h-[44px] flex-1 cursor-pointer rounded-[10px] bg-[#062f58] font-sans text-[14px] font-semibold text-white hover:bg-[#0a5b91]"
                >
                  Create Case Record
                </button>
                <button
                  type="button"
                  onClick={() => setIntakeOpen(false)}
                  className="h-[44px] cursor-pointer rounded-[10px] border border-[#a0dbf3] px-4 font-sans text-[14px] font-semibold text-[#062f58] hover:bg-[#a0dbf3]/20"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
