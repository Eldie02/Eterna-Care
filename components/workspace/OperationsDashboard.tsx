"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { emitDatabaseSync, useDatabaseSync } from "@/lib/utils/client-sync";
import type {
  CaseStage,
  ChapelFacilityRecord,
  CustomerInquiryRecord,
  CustomerRecord,
  FuneralCaseRecord,
  FuneralPackageRecord,
  PreNeedContractRecord,
  StaffMemberRecord,
} from "@/types/domain";

type OpsTab = "cases" | "inquiries" | "customers" | "scheduler" | "preneed";

const STAGES: readonly CaseStage[] = [
  "INTAKE",
  "EMBALMING",
  "CHAPEL_VIEWING",
  "INTERMENT",
  "COMPLETED",
];

function fmtPhp(val: number): string {
  return `₱${val.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;
}

export function OperationsDashboard() {
  const [activeTab, setActiveTab] = useState<OpsTab>("cases");
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const [cases, setCases] = useState<FuneralCaseRecord[]>([]);
  const [inquiries, setInquiries] = useState<CustomerInquiryRecord[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [chapels, setChapels] = useState<ChapelFacilityRecord[]>([]);
  const [staff, setStaff] = useState<StaffMemberRecord[]>([]);
  const [packages, setPackages] = useState<FuneralPackageRecord[]>([]);
  const [contracts, setContracts] = useState<PreNeedContractRecord[]>([]);

  // Cases tab
  const [caseFilter, setCaseFilter] = useState<"all" | "hold" | "viewing">("all");
  const [newCaseCustomerId, setNewCaseCustomerId] = useState("");
  const [newCasePackageId, setNewCasePackageId] = useState("2");
  const [newCaseDeceased, setNewCaseDeceased] = useState("");
  const [newCaseCertRef, setNewCaseCertRef] = useState("");
  const [permitInputs, setPermitInputs] = useState<Record<number, string>>({});

  // Inquiries conversion
  const [convertingInq, setConvertingInq] = useState<CustomerInquiryRecord | null>(null);
  const [convDeceased, setConvDeceased] = useState("");
  const [convPkgId, setConvPkgId] = useState("2");
  const [convCertRef, setConvCertRef] = useState("");

  // Customers tab
  const [custSearch, setCustSearch] = useState("");
  const [custName, setCustName] = useState("");
  const [custEmail, setCustEmail] = useState("");
  const [custMobile, setCustMobile] = useState("");
  const [custBarangay, setCustBarangay] = useState("Brgy. Menzi");
  const [historyData, setHistoryData] = useState<{
    customer: CustomerRecord;
    cases: FuneralCaseRecord[];
    contracts: PreNeedContractRecord[];
  } | null>(null);

  // Scheduler tab
  const [schedCaseId, setSchedCaseId] = useState("");
  const [schedChapelId, setSchedChapelId] = useState("");
  const [schedDirectorId, setSchedDirectorId] = useState("");
  const [schedEmbalmerId, setSchedEmbalmerId] = useState("");
  const [schedDriverId, setSchedDriverId] = useState("");
  const [schedStart, setSchedStart] = useState("2026-12-31 08:00:00");
  const [schedEnd, setSchedEnd] = useState("2027-01-03 18:00:00");
  const [schedInterment, setSchedInterment] = useState("2027-01-04 10:00:00");

  // UC-04 Pre-Need Enrollment tab
  const [pnCustomerId, setPnCustomerId] = useState("");
  const [pnPackageId, setPnPackageId] = useState("2");
  const [pnContractNo, setPnContractNo] = useState("");
  const [pnPrice, setPnPrice] = useState("90000");
  const [pnDownpayment, setPnDownpayment] = useState("15000");
  const [pnEnrollDate, setPnEnrollDate] = useState("2026-12-31");
  const [pnFile, setPnFile] = useState<File | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [cRes, iRes, cuRes, chRes, sRes, pRes, pnRes] = await Promise.all([
        fetch("/api/funeral-cases", { cache: "no-store" }),
        fetch("/api/inquiries", { cache: "no-store" }),
        fetch("/api/customers", { cache: "no-store" }),
        fetch("/api/chapels", { cache: "no-store" }),
        fetch("/api/staff", { cache: "no-store" }),
        fetch("/api/packages", { cache: "no-store" }),
        fetch("/api/pre-need", { cache: "no-store" }),
      ]);
      if (cRes.ok) {
        const d = (await cRes.json()) as { cases: FuneralCaseRecord[] };
        setCases(d.cases || []);
        if (d.cases?.length) {
          setSchedCaseId((prev) => prev || String(d.cases[0].caseId));
        }
      }
      if (iRes.ok) {
        const d = (await iRes.json()) as { inquiries: CustomerInquiryRecord[] };
        setInquiries(d.inquiries || []);
      }
      if (cuRes.ok) {
        const d = (await cuRes.json()) as { customers: CustomerRecord[] };
        setCustomers(d.customers || []);
        if (d.customers?.length) {
          const first = String(d.customers[0].customerId);
          setNewCaseCustomerId((p) => p || first);
          setPnCustomerId((p) => p || first);
        }
      }
      if (chRes.ok) {
        const d = (await chRes.json()) as { chapels: ChapelFacilityRecord[] };
        setChapels(d.chapels || []);
        if (d.chapels?.length) {
          setSchedChapelId((p) => p || String(d.chapels[0].chapelId));
        }
      }
      if (sRes.ok) {
        const d = (await sRes.json()) as { staff: StaffMemberRecord[] };
        setStaff(d.staff || []);
      }
      if (pRes.ok) {
        const d = (await pRes.json()) as { packages: FuneralPackageRecord[] };
        setPackages(d.packages || []);
      }
      if (pnRes.ok) {
        const d = (await pnRes.json()) as { contracts: PreNeedContractRecord[] };
        setContracts(d.contracts || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useDatabaseSync(loadAll);

  const filteredCases = useMemo(() => {
    if (caseFilter === "hold") return cases.filter((c) => !c.pd856Verified);
    if (caseFilter === "viewing") {
      return cases.filter((c) => c.currentStage === "CHAPEL_VIEWING");
    }
    return cases;
  }, [cases, caseFilter]);

  const filteredCustomers = useMemo(() => {
    const q = custSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.mobileNo.toLowerCase().includes(q)
    );
  }, [customers, custSearch]);

  async function handleCreateCase(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    const res = await fetch("/api/funeral-cases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: Number(newCaseCustomerId),
        packageId: Number(newCasePackageId),
        deceasedFullName: newCaseDeceased,
        deathCertRef: newCaseCertRef || null,
      }),
    });
    const d = (await res.json()) as { ok: boolean; error?: string; funeralCase?: FuneralCaseRecord };
    if (!res.ok || !d.ok) {
      setBanner({ tone: "err", text: d.error || "Failed to create case." });
      return;
    }
    setNewCaseDeceased("");
    setNewCaseCertRef("");
    setBanner({
      tone: "ok",
      text: `Created case ${d.funeralCase?.caseNumber} in MySQL and notified family.`,
    });
    emitDatabaseSync("cases");
    await loadAll();
  }

  async function handleVerifyPermit(caseId: number) {
    setBanner(null);
    const cert = (permitInputs[caseId] || `DC-2026-0${200 + caseId}`).trim();
    const res = await fetch(`/api/funeral-cases/${caseId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "VERIFY_PD856", deathCertRef: cert }),
    });
    const d = (await res.json()) as { ok: boolean; error?: string };
    if (!res.ok || !d.ok) {
      setBanner({ tone: "err", text: d.error || "Permit verification failed." });
      return;
    }
    setBanner({ tone: "ok", text: `P.D. 856 Certificate ${cert} verified in MySQL.` });
    emitDatabaseSync("cases");
    await loadAll();
  }

  async function handleAdvanceStage(caseId: number, nextStage: CaseStage) {
    setBanner(null);
    const res = await fetch(`/api/funeral-cases/${caseId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ADVANCE_STAGE", nextStage }),
    });
    const d = (await res.json()) as { ok: boolean; error?: string };
    if (!res.ok || !d.ok) {
      setBanner({ tone: "err", text: d.error || "Unable to update stage." });
      return;
    }
    setBanner({
      tone: "ok",
      text: `Case milestone updated to ${nextStage.replace(/_/g, " ")} and synced to Family Portal.`,
    });
    emitDatabaseSync("cases");
    await loadAll();
  }

  async function handleConvertInquiry(e: FormEvent) {
    e.preventDefault();
    if (!convertingInq) return;
    setBanner(null);
    const res = await fetch(`/api/inquiries/${convertingInq.inquiryId}/convert`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        deceasedFullName: convDeceased,
        packageId: Number(convPkgId),
        deathCertRef: convCertRef || null,
      }),
    });
    const d = (await res.json()) as { ok: boolean; error?: string; funeralCase?: FuneralCaseRecord };
    if (!res.ok || !d.ok) {
      setBanner({ tone: "err", text: d.error || "Conversion failed." });
      return;
    }
    setConvertingInq(null);
    setConvDeceased("");
    setConvCertRef("");
    setBanner({
      tone: "ok",
      text: `Inquiry #${convertingInq.inquiryId} converted into Funeral Case ${d.funeralCase?.caseNumber}.`,
    });
    emitDatabaseSync("cases");
    await loadAll();
  }

  async function handleCreateCustomer(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    const res = await fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: custName,
        email: custEmail,
        mobileNo: custMobile,
        addressBarangay: custBarangay,
      }),
    });
    const d = (await res.json()) as { ok: boolean; error?: string; customer?: CustomerRecord };
    if (!res.ok || !d.ok) {
      setBanner({ tone: "err", text: d.error || "Customer creation failed." });
      return;
    }
    setCustName("");
    setCustEmail("");
    setCustMobile("");
    setBanner({ tone: "ok", text: `Registered customer ${d.customer?.fullName}.` });
    emitDatabaseSync("customers");
    await loadAll();
  }

  async function handleLoadCustomerHistory(customerId: number) {
    const res = await fetch(`/api/customers/${customerId}`, { cache: "no-store" });
    if (res.ok) {
      const d = (await res.json()) as {
        customer: CustomerRecord;
        cases: FuneralCaseRecord[];
        contracts: PreNeedContractRecord[];
      };
      setHistoryData(d);
    }
  }

  async function handleAssignResources(e: FormEvent) {
    e.preventDefault();
    if (!schedCaseId) return;
    setBanner(null);
    const res = await fetch(`/api/funeral-cases/${schedCaseId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "ASSIGN_RESOURCES",
        chapelId: schedChapelId ? Number(schedChapelId) : null,
        directorStaffId: schedDirectorId ? Number(schedDirectorId) : null,
        embalmerStaffId: schedEmbalmerId ? Number(schedEmbalmerId) : null,
        driverStaffId: schedDriverId ? Number(schedDriverId) : null,
        viewingStart: schedStart,
        viewingEnd: schedEnd,
        intermentDatetime: schedInterment,
      }),
    });
    const d = (await res.json()) as { ok: boolean; error?: string; funeralCase?: FuneralCaseRecord };
    if (!res.ok || !d.ok) {
      setBanner({ tone: "err", text: d.error || "Resource assignment blocked." });
      return;
    }
    setBanner({
      tone: "ok",
      text: `Assigned chapel & crew to ${d.funeralCase?.caseNumber} (${d.funeralCase?.chapelName || "Crew updated"}).`,
    });
    emitDatabaseSync("cases");
    await loadAll();
  }

  async function handleEnrollPreNeed(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    let agreementDocumentId: number | null = null;

    if (pnFile) {
      const fd = new FormData();
      fd.append("file", pnFile);
      fd.append("ownerType", "PRE_NEED_CONTRACT");
      fd.append("ownerId", "0");
      const upRes = await fetch("/api/documents", { method: "POST", body: fd });
      const upJson = (await upRes.json()) as { ok: boolean; error?: string; document?: { documentId: number } };
      if (!upRes.ok || !upJson.ok) {
        setBanner({ tone: "err", text: upJson.error || "Agreement upload failed." });
        return;
      }
      agreementDocumentId = upJson.document?.documentId ?? null;
    }

    const res = await fetch("/api/pre-need", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: Number(pnCustomerId),
        packageId: Number(pnPackageId),
        contractNumber: pnContractNo.trim() || undefined,
        contractPrice: Number(pnPrice),
        downpaymentAmount: Number(pnDownpayment),
        termMonths: 36,
        enrollmentDate: pnEnrollDate,
        agreementDocumentId,
      }),
    });
    const d = (await res.json()) as {
      ok: boolean;
      code?: string;
      error?: string;
      contract?: PreNeedContractRecord;
      scheduleSummary?: { rowCount: number; totalScheduled: number };
    };
    if (!res.ok || !d.ok) {
      setBanner({
        tone: "err",
        text: `${d.code ? `[${d.code}] ` : ""}${d.error || "Pre-Need enrollment failed."}`,
      });
      return;
    }

    setPnContractNo("");
    setPnFile(null);
    setBanner({
      tone: "ok",
      text: `Enrolled ${d.contract?.contractNumber} with ${d.scheduleSummary?.rowCount} installments totaling ${fmtPhp(d.scheduleSummary?.totalScheduled || 0)}. Visible now in Family Portal.`,
    });
    emitDatabaseSync("pre-need");
    await loadAll();
  }

  const newInquiriesCount = inquiries.filter((i) => i.status === "NEW").length;
  const openChapelsCount = chapels.filter((ch) => ch.status === "AVAILABLE").length;

  return (
    <div className="flex flex-col gap-6">
      {/* KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">ACTIVE FUNERAL CASES</p>
          <p className="mt-2 font-serif text-[30px] font-semibold text-[#062f58]">{cases.length}</p>
          <p className="mt-1 font-sans text-[12px] text-[#309a62]">
            {cases.filter((c) => c.pd856Verified).length} P.D. 856 cleared
          </p>
        </div>
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">OPEN FAMILY INQUIRIES</p>
          <p className="mt-2 font-serif text-[30px] font-semibold text-[#062f58]">{newInquiriesCount}</p>
          <p className="mt-1 font-sans text-[12px] text-[#475569]">{inquiries.length} total logged</p>
        </div>
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">4-CHAPEL AVAILABILITY</p>
          <p className="mt-2 font-serif text-[30px] font-semibold text-[#062f58]">
            {openChapelsCount} / {chapels.length || 4}
          </p>
          <p className="mt-1 font-sans text-[12px] text-[#309a62]">Menzi, Mati Complex</p>
        </div>
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">PRE-NEED CONTRACTS</p>
          <p className="mt-2 font-serif text-[30px] font-semibold text-[#062f58]">{contracts.length}</p>
          <p className="mt-1 font-sans text-[12px] text-[#475569]">R.A. 9829 Admin Records</p>
        </div>
      </section>

      {banner && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-[12px] border px-4 py-3 font-sans text-[13.5px] font-medium ${
            banner.tone === "ok"
              ? "border-[#309a62]/45 bg-[#309a62]/10 text-[#062f58]"
              : "border-[#062f58] bg-[#a0dbf3]/30 text-[#062f58]"
          }`}
        >
          <span>{banner.text}</span>
          <button type="button" onClick={() => setBanner(null)} className="cursor-pointer font-bold">
            ✕
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 rounded-[14px] border border-[#a0dbf3]/80 bg-white p-2">
        {(
          [
            { id: "cases", label: `Funeral Cases (${cases.length})` },
            { id: "inquiries", label: `Inquiry Inbox (${newInquiriesCount})` },
            { id: "customers", label: `Customers (${customers.length})` },
            { id: "scheduler", label: "Chapel & Crew Scheduler" },
            { id: "preneed", label: "UC-04 Pre-Need Enrollment" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`cursor-pointer rounded-[10px] px-4 py-2 font-sans text-[13px] font-semibold transition-colors ${
              activeTab === t.id
                ? "bg-[#062f58] text-white"
                : "text-[#062f58] hover:bg-[#a0dbf3]/25"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && <div className="h-[220px] animate-pulse rounded-[16px] bg-[#a0dbf3]/20" />}

      {/* TAB 1: CASES */}
      {!loading && activeTab === "cases" && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.55fr_1fr]">
          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
              <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
                Active Funeral Service Cases
              </h2>
              <div className="flex gap-1.5 font-sans text-[12px]">
                {(["all", "hold", "viewing"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setCaseFilter(f)}
                    className={`cursor-pointer rounded-full px-3 py-1 font-semibold ${
                      caseFilter === f
                        ? "bg-[#062f58] text-white"
                        : "border border-[#a0dbf3] text-[#062f58]"
                    }`}
                  >
                    {f === "all" ? "All" : f === "hold" ? "P.D. 856 Hold" : "Viewing"}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              {filteredCases.map((fc) => (
                <article
                  key={fc.caseId}
                  className="rounded-[14px] border border-[#a0dbf3]/75 bg-[#a0dbf3]/8 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-[11.5px] font-semibold text-[#0a5b91]">
                        {fc.caseNumber} · {fc.packageName} ({fmtPhp(fc.totalContractAmount)})
                      </p>
                      <h3 className="font-serif text-[18px] font-semibold text-[#062f58]">
                        {fc.deceasedFullName}{" "}
                        <span className="font-sans text-[13px] font-normal text-[#475569]">
                          · Family: {fc.customerName}
                        </span>
                      </h3>
                      <p className="mt-1 font-sans text-[12.5px] text-[#475569]">
                        Chapel: <strong>{fc.chapelName || "Unassigned"}</strong> · Director:{" "}
                        <strong>{fc.directorName || "—"}</strong> · Embalmer:{" "}
                        <strong>{fc.embalmerName || "—"}</strong>
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                        fc.pd856Verified
                          ? "bg-[#309a62]/15 text-[#309a62]"
                          : "border border-[#0a5b91]/40 bg-[#a0dbf3]/35 text-[#062f58]"
                      }`}
                    >
                      {fc.pd856Verified ? `P.D. 856 OK (${fc.deathCertRef})` : "HOLD: NO PERMIT"}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#a0dbf3]/50 pt-3">
                    {!fc.pd856Verified ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          placeholder="DC-2026-0215"
                          value={permitInputs[fc.caseId] || ""}
                          onChange={(e) =>
                            setPermitInputs((prev) => ({
                              ...prev,
                              [fc.caseId]: e.target.value,
                            }))
                          }
                          className="h-[34px] w-[155px] rounded-[8px] border border-[#94a3b8] bg-white px-2.5 font-mono text-[12px]"
                        />
                        <button
                          type="button"
                          onClick={() => handleVerifyPermit(fc.caseId)}
                          className="h-[34px] cursor-pointer rounded-[8px] bg-[#309a62] px-3 font-sans text-[12px] font-semibold text-white hover:bg-[#062f58]"
                        >
                          Verify P.D. 856 Permit
                        </button>
                      </div>
                    ) : (
                      <span className="font-sans text-[12px] font-semibold text-[#062f58]">
                        5-Stage Milestone Sync:
                      </span>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {STAGES.map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleAdvanceStage(fc.caseId, st)}
                          className={`cursor-pointer rounded-[7px] px-2.5 py-1 font-mono text-[10.5px] font-semibold transition-colors ${
                            fc.currentStage === st
                              ? "bg-[#062f58] text-white"
                              : "border border-[#a0dbf3] bg-white text-[#062f58] hover:bg-[#a0dbf3]/30"
                          }`}
                        >
                          {st.replace(/_/g, " ")}
                        </button>
                      ))}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* New Funeral Case Form */}
          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
            <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
              Open New Funeral Case
            </h2>
            <form onSubmit={handleCreateCase} className="mt-4 flex flex-col gap-3 font-sans text-[13.5px]">
              <div>
                <label className="font-semibold text-[#062f58]">Customer / Family Rep</label>
                <select
                  value={newCaseCustomerId}
                  onChange={(e) => setNewCaseCustomerId(e.target.value)}
                  className="mt-1 h-[40px] w-full rounded-[10px] border border-[#94a3b8] bg-white px-3"
                >
                  {customers.map((c) => (
                    <option key={c.customerId} value={c.customerId}>
                      {c.fullName} ({c.mobileNo})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-[#062f58]">Deceased Full Name</label>
                <input
                  type="text"
                  required
                  value={newCaseDeceased}
                  onChange={(e) => setNewCaseDeceased(e.target.value)}
                  placeholder="e.g., Eduardo M. Bautista"
                  className="mt-1 h-[40px] w-full rounded-[10px] border border-[#94a3b8] px-3"
                />
              </div>
              <div>
                <label className="font-semibold text-[#062f58]">Funeral Package</label>
                <select
                  value={newCasePackageId}
                  onChange={(e) => setNewCasePackageId(e.target.value)}
                  className="mt-1 h-[40px] w-full rounded-[10px] border border-[#94a3b8] bg-white px-3"
                >
                  {packages.map((p) => (
                    <option key={p.packageId} value={p.packageId}>
                      {p.packageName} — {fmtPhp(p.basePrice)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-[#062f58]">
                  P.D. 856 Death Cert Ref (optional — leave blank for Intake Hold)
                </label>
                <input
                  type="text"
                  value={newCaseCertRef}
                  onChange={(e) => setNewCaseCertRef(e.target.value)}
                  placeholder="DC-2026-0210"
                  className="mt-1 h-[40px] w-full rounded-[10px] border border-[#94a3b8] px-3 font-mono"
                />
              </div>
              <button
                type="submit"
                className="mt-2 h-[42px] cursor-pointer rounded-[10px] bg-[#062f58] font-semibold text-white hover:bg-[#0a5b91]"
              >
                Create Funeral Case in MySQL
              </button>
            </form>
          </section>
        </div>
      )}

      {/* TAB 2: INQUIRY INBOX */}
      {!loading && activeTab === "inquiries" && (
        <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
          <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
            Family Portal Inquiry Inbox (Convert to Active Case)
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left font-sans text-[13.5px]">
              <thead>
                <tr className="border-b border-[#a0dbf3] bg-[#a0dbf3]/15 text-[11.5px] font-semibold text-[#062f58]">
                  <th className="p-3">INQUIRY</th>
                  <th className="p-3">CONTACT</th>
                  <th className="p-3">TYPE / PREFERENCE</th>
                  <th className="p-3">NOTES</th>
                  <th className="p-3">STATUS</th>
                  <th className="p-3">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#a0dbf3]/40">
                {inquiries.map((inq) => (
                  <tr key={inq.inquiryId}>
                    <td className="p-3 font-mono font-semibold text-[#062f58]">
                      INQ-{inq.inquiryId}
                    </td>
                    <td className="p-3">
                      <p className="font-semibold text-[#062f58]">{inq.contactName}</p>
                      <p className="text-[12px] text-[#475569]">{inq.contactPhone}</p>
                    </td>
                    <td className="p-3">
                      <p className="font-medium text-[#0a5b91]">{inq.inquiryType}</p>
                      <p className="text-[12px] text-[#475569]">
                        {inq.preferredPackageName || inq.preferredChapelName || "General"}
                      </p>
                    </td>
                    <td className="max-w-[240px] p-3 text-[12.5px] text-[#475569]">
                      {inq.notes || "—"}
                    </td>
                    <td className="p-3">
                      <span className="rounded-full bg-[#a0dbf3]/30 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#062f58]">
                        {inq.status}
                        {inq.convertedCaseNumber ? ` (${inq.convertedCaseNumber})` : ""}
                      </span>
                    </td>
                    <td className="p-3">
                      {inq.status !== "CONVERTED" ? (
                        <button
                          type="button"
                          onClick={() => {
                            setConvertingInq(inq);
                            setConvPkgId(String(inq.preferredPackageId || 2));
                            setConvDeceased("");
                            setConvCertRef("");
                          }}
                          className="cursor-pointer rounded-[8px] bg-[#062f58] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#0a5b91]"
                        >
                          Convert to Case
                        </button>
                      ) : (
                        <span className="text-[12px] font-semibold text-[#309a62]">Converted ✓</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {convertingInq && (
            <form
              onSubmit={handleConvertInquiry}
              className="mt-5 grid grid-cols-1 gap-3 rounded-[14px] border border-[#0a5b91] bg-[#a0dbf3]/15 p-4 md:grid-cols-4"
            >
              <div className="md:col-span-4 flex items-center justify-between">
                <p className="font-sans text-[14px] font-semibold text-[#062f58]">
                  Converting INQ-{convertingInq.inquiryId} ({convertingInq.contactName}) to Funeral Case
                </p>
                <button
                  type="button"
                  onClick={() => setConvertingInq(null)}
                  className="cursor-pointer text-sm font-bold text-[#062f58]"
                >
                  ✕
                </button>
              </div>
              <input
                type="text"
                required
                placeholder="Deceased Full Name"
                value={convDeceased}
                onChange={(e) => setConvDeceased(e.target.value)}
                className="h-[38px] rounded-[8px] border border-[#94a3b8] bg-white px-3 text-[13px]"
              />
              <select
                value={convPkgId}
                onChange={(e) => setConvPkgId(e.target.value)}
                className="h-[38px] rounded-[8px] border border-[#94a3b8] bg-white px-3 text-[13px]"
              >
                {packages.map((p) => (
                  <option key={p.packageId} value={p.packageId}>
                    {p.packageName}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Optional DC Ref (DC-2026-...)"
                value={convCertRef}
                onChange={(e) => setConvCertRef(e.target.value)}
                className="h-[38px] rounded-[8px] border border-[#94a3b8] bg-white px-3 font-mono text-[13px]"
              />
              <button
                type="submit"
                className="h-[38px] cursor-pointer rounded-[8px] bg-[#309a62] font-sans text-[13px] font-semibold text-white hover:bg-[#062f58]"
              >
                Confirm Case Creation
              </button>
            </form>
          )}
        </section>
      )}

      {/* TAB 3: CUSTOMERS */}
      {!loading && activeTab === "customers" && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr]">
          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
              <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
                Customer &amp; Family Directory
              </h2>
              <input
                type="search"
                value={custSearch}
                onChange={(e) => setCustSearch(e.target.value)}
                placeholder="Search name, email, phone..."
                className="h-[36px] rounded-[8px] border border-[#a0dbf3] px-3 text-[13px]"
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left font-sans text-[13px]">
                <thead>
                  <tr className="border-b border-[#a0dbf3] bg-[#a0dbf3]/15 text-[11.5px] font-semibold text-[#062f58]">
                    <th className="p-2.5">NAME</th>
                    <th className="p-2.5">CONTACT</th>
                    <th className="p-2.5">BARANGAY</th>
                    <th className="p-2.5">RECORDS</th>
                    <th className="p-2.5">HISTORY</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#a0dbf3]/40">
                  {filteredCustomers.map((c) => (
                    <tr key={c.customerId}>
                      <td className="p-2.5 font-semibold text-[#062f58]">{c.fullName}</td>
                      <td className="p-2.5 text-[#475569]">
                        {c.email}
                        <br />
                        {c.mobileNo}
                      </td>
                      <td className="p-2.5 text-[#475569]">{c.addressBarangay}</td>
                      <td className="p-2.5 font-mono text-[12px] text-[#0a5b91]">
                        {c.activeCasesCount ?? 0} cases · {c.activeContractsCount ?? 0} plans
                      </td>
                      <td className="p-2.5">
                        <button
                          type="button"
                          onClick={() => handleLoadCustomerHistory(c.customerId)}
                          className="cursor-pointer font-semibold text-[#0a5b91] hover:underline"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {historyData && (
              <div className="mt-4 rounded-[12px] border border-[#74d0ea] bg-[#a0dbf3]/15 p-4 font-sans text-[13px]">
                <div className="flex justify-between">
                  <p className="font-semibold text-[#062f58]">
                    Service History: {historyData.customer.fullName}
                  </p>
                  <button
                    type="button"
                    onClick={() => setHistoryData(null)}
                    className="cursor-pointer font-bold text-[#062f58]"
                  >
                    ✕
                  </button>
                </div>
                <p className="mt-1 text-[#475569]">
                  Cases:{" "}
                  {historyData.cases.map((fc) => `${fc.caseNumber} (${fc.currentStage})`).join(", ") || "None"}
                </p>
                <p className="mt-0.5 text-[#475569]">
                  Pre-Need:{" "}
                  {historyData.contracts.map((pn) => `${pn.contractNumber} (${fmtPhp(pn.remainingBalance)} bal)`).join(", ") || "None"}
                </p>
              </div>
            )}
          </section>

          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
            <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
              Register Walk-In Customer
            </h2>
            <form onSubmit={handleCreateCustomer} className="mt-4 flex flex-col gap-3 font-sans text-[13.5px]">
              <input
                type="text"
                required
                placeholder="Full Name"
                value={custName}
                onChange={(e) => setCustName(e.target.value)}
                className="h-[40px] rounded-[10px] border border-[#94a3b8] px-3"
              />
              <input
                type="email"
                required
                placeholder="Email Address"
                value={custEmail}
                onChange={(e) => setCustEmail(e.target.value)}
                className="h-[40px] rounded-[10px] border border-[#94a3b8] px-3"
              />
              <input
                type="tel"
                required
                placeholder="+63 917 ..."
                value={custMobile}
                onChange={(e) => setCustMobile(e.target.value)}
                className="h-[40px] rounded-[10px] border border-[#94a3b8] px-3"
              />
              <input
                type="text"
                required
                placeholder="Barangay"
                value={custBarangay}
                onChange={(e) => setCustBarangay(e.target.value)}
                className="h-[40px] rounded-[10px] border border-[#94a3b8] px-3"
              />
              <button
                type="submit"
                className="mt-1 h-[42px] cursor-pointer rounded-[10px] bg-[#062f58] font-semibold text-white hover:bg-[#0a5b91]"
              >
                Save Customer Record
              </button>
            </form>
          </section>
        </div>
      )}

      {/* TAB 4: CHAPEL & CREW SCHEDULER */}
      {!loading && activeTab === "scheduler" && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.35fr_1fr]">
          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
            <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
              Menzi 4-Chapel Status &amp; Crew Roster
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {chapels.map((ch) => (
                <div
                  key={ch.chapelId}
                  className="rounded-[14px] border border-[#a0dbf3]/80 bg-[#a0dbf3]/10 p-4"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-sans text-[14px] font-semibold text-[#062f58]">
                      {ch.chapelName}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10.5px] font-bold ${
                        ch.status === "AVAILABLE"
                          ? "bg-[#309a62]/15 text-[#309a62]"
                          : "bg-[#062f58] text-white"
                      }`}
                    >
                      {ch.status}
                    </span>
                  </div>
                  <p className="mt-1 font-sans text-[12px] text-[#475569]">
                    Cap {ch.capacity} · {fmtPhp(ch.dailyRate)}/day
                  </p>
                  {ch.activeCaseNumber && (
                    <p className="mt-1 font-mono text-[11.5px] text-[#0a5b91]">
                      Booked: {ch.activeCaseNumber} ({ch.activeDeceasedName})
                    </p>
                  )}
                </div>
              ))}
            </div>

            <h3 className="mt-6 font-sans text-[14px] font-semibold text-[#062f58]">
              Licensed Staff, Embalmers &amp; Hearse Drivers
            </h3>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {staff.map((st) => (
                <div
                  key={st.staffId}
                  className="flex items-center justify-between rounded-[10px] border border-[#a0dbf3]/60 px-3 py-2 font-sans text-[12.5px]"
                >
                  <div>
                    <p className="font-semibold text-[#062f58]">{st.fullName}</p>
                    <p className="text-[11px] text-[#475569]">
                      {st.specialtyRole.replace(/_/g, " ")} · {st.licenseNo}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#a0dbf3]/25 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#062f58]">
                    {st.availabilityStatus}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
            <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
              Assign Chapel &amp; Service Crew
            </h2>
            <form onSubmit={handleAssignResources} className="mt-4 flex flex-col gap-3 font-sans text-[13px]">
              <div>
                <label className="font-semibold text-[#062f58]">Funeral Case</label>
                <select
                  value={schedCaseId}
                  onChange={(e) => setSchedCaseId(e.target.value)}
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#94a3b8] bg-white px-3"
                >
                  {cases.map((fc) => (
                    <option key={fc.caseId} value={fc.caseId}>
                      {fc.caseNumber} — {fc.deceasedFullName} ({fc.pd856Verified ? "Permit OK" : "HOLD"})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-[#062f58]">Chapel Facility (Conflict-Checked)</label>
                <select
                  value={schedChapelId}
                  onChange={(e) => setSchedChapelId(e.target.value)}
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#94a3b8] bg-white px-3"
                >
                  <option value="">— No Chapel Change —</option>
                  {chapels.map((ch) => (
                    <option key={ch.chapelId} value={ch.chapelId}>
                      {ch.chapelName} ({ch.status})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <select
                  value={schedDirectorId}
                  onChange={(e) => setSchedDirectorId(e.target.value)}
                  className="h-[38px] rounded-[8px] border border-[#94a3b8] bg-white px-2"
                >
                  <option value="">Director</option>
                  {staff
                    .filter((s) => s.specialtyRole === "FUNERAL_DIRECTOR")
                    .map((s) => (
                      <option key={s.staffId} value={s.staffId}>
                        {s.fullName}
                      </option>
                    ))}
                </select>
                <select
                  value={schedEmbalmerId}
                  onChange={(e) => setSchedEmbalmerId(e.target.value)}
                  className="h-[38px] rounded-[8px] border border-[#94a3b8] bg-white px-2"
                >
                  <option value="">Embalmer</option>
                  {staff
                    .filter((s) => s.specialtyRole === "LICENSED_EMBALMER")
                    .map((s) => (
                      <option key={s.staffId} value={s.staffId}>
                        {s.fullName}
                      </option>
                    ))}
                </select>
                <select
                  value={schedDriverId}
                  onChange={(e) => setSchedDriverId(e.target.value)}
                  className="h-[38px] rounded-[8px] border border-[#94a3b8] bg-white px-2"
                >
                  <option value="">Hearse Driver</option>
                  {staff
                    .filter((s) => s.specialtyRole === "CEREMONIAL_DRIVER")
                    .map((s) => (
                      <option key={s.staffId} value={s.staffId}>
                        {s.fullName}
                      </option>
                    ))}
                </select>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={schedStart}
                  onChange={(e) => setSchedStart(e.target.value)}
                  placeholder="Viewing Start (YYYY-MM-DD HH:MM:SS)"
                  className="h-[38px] rounded-[8px] border border-[#94a3b8] px-2.5 font-mono text-[12px]"
                />
                <input
                  type="text"
                  value={schedEnd}
                  onChange={(e) => setSchedEnd(e.target.value)}
                  placeholder="Viewing End (YYYY-MM-DD HH:MM:SS)"
                  className="h-[38px] rounded-[8px] border border-[#94a3b8] px-2.5 font-mono text-[12px]"
                />
              </div>
              <input
                type="text"
                value={schedInterment}
                onChange={(e) => setSchedInterment(e.target.value)}
                placeholder="Interment Datetime"
                className="h-[38px] rounded-[8px] border border-[#94a3b8] px-2.5 font-mono text-[12px]"
              />
              <button
                type="submit"
                className="mt-1 h-[42px] cursor-pointer rounded-[10px] bg-[#062f58] font-semibold text-white hover:bg-[#0a5b91]"
              >
                Save Assignment &amp; Lock Chapel
              </button>
            </form>
          </section>
        </div>
      )}

      {/* TAB 5: UC-04 PRE-NEED ENROLLMENT */}
      {!loading && activeTab === "preneed" && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_1.35fr]">
          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
            <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
              UC-04: Enroll 36-Month Pre-Need Plan
            </h2>
            <p className="mt-1 font-sans text-[12.5px] text-[#475569]">
              Enforces unique IC-PN-* references (returns ERR_DUP_CONTRACT_REF on duplicate)
              and generates an exact centavo-balanced 36-month schedule.
            </p>
            <form onSubmit={handleEnrollPreNeed} className="mt-4 flex flex-col gap-3 font-sans text-[13px]">
              <div>
                <label className="font-semibold text-[#062f58]">Customer</label>
                <select
                  value={pnCustomerId}
                  onChange={(e) => setPnCustomerId(e.target.value)}
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#94a3b8] bg-white px-3"
                >
                  {customers.map((c) => (
                    <option key={c.customerId} value={c.customerId}>
                      {c.fullName} ({c.email})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-[#062f58]">Package Tier</label>
                <select
                  value={pnPackageId}
                  onChange={(e) => setPnPackageId(e.target.value)}
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#94a3b8] bg-white px-3"
                >
                  {packages.map((p) => (
                    <option key={p.packageId} value={p.packageId}>
                      {p.packageName} ({fmtPhp(p.basePrice)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-[#062f58]">
                  IC Contract Ref (leave blank to auto-generate, or test IC-PN-2026-8821)
                </label>
                <input
                  type="text"
                  value={pnContractNo}
                  onChange={(e) => setPnContractNo(e.target.value)}
                  placeholder="IC-PN-2026-9001"
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#94a3b8] px-3 font-mono"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-semibold text-[#062f58]">Price (PHP)</label>
                  <input
                    type="number"
                    min="1000"
                    required
                    value={pnPrice}
                    onChange={(e) => setPnPrice(e.target.value)}
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-[#94a3b8] px-2.5"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#062f58]">Downpayment</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={pnDownpayment}
                    onChange={(e) => setPnDownpayment(e.target.value)}
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-[#94a3b8] px-2.5"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#062f58]">Start Date</label>
                  <input
                    type="date"
                    required
                    value={pnEnrollDate}
                    onChange={(e) => setPnEnrollDate(e.target.value)}
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-[#94a3b8] px-2"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold text-[#062f58]">
                  Signed Agreement Copy (PDF/PNG/JPG, optional)
                </label>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => setPnFile(e.target.files?.[0] || null)}
                  className="mt-1 block w-full text-[12px] text-[#475569]"
                />
              </div>
              <button
                type="submit"
                className="mt-1 h-[42px] cursor-pointer rounded-[10px] bg-[#062f58] font-semibold text-white hover:bg-[#0a5b91]"
              >
                Enroll Contract &amp; Generate 36 Installments
              </button>
            </form>
          </section>

          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
            <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
              Enrolled Pre-Need Contracts ({contracts.length})
            </h2>
            <div className="mt-4 flex flex-col gap-3">
              {contracts.map((c) => (
                <div
                  key={c.contractId}
                  className="rounded-[12px] border border-[#a0dbf3]/80 bg-[#a0dbf3]/10 p-4 font-sans text-[13px]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[#062f58]">{c.contractNumber}</span>
                    <span className="rounded-full bg-[#309a62]/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#309a62]">
                      {c.status} · {c.paidInstallmentsCount ?? 0}/{c.termMonths} paid
                    </span>
                  </div>
                  <p className="mt-1 font-semibold text-[#062f58]">
                    {c.customerName} — {c.planTitle}
                  </p>
                  <p className="mt-0.5 text-[#475569]">
                    Price: {fmtPhp(c.contractPrice)} · Paid: {fmtPhp(c.totalPaid)} · Balance:{" "}
                    <strong className="text-[#0a5b91]">{fmtPhp(c.remainingBalance)}</strong>
                  </p>
                  {c.agreementDocumentId && (
                    <a
                      href={`/api/documents/${c.agreementDocumentId}`}
                      className="mt-2 inline-block font-semibold text-[#0a5b91] hover:underline"
                    >
                      Download Agreement ({c.agreementFilename || "PDF"})
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
