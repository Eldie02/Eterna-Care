"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { emitDatabaseSync, useDatabaseSync } from "@/lib/utils/client-sync";
import type {
  ActorCode,
  AuditLogRecord,
  PurchaseOrderRecord,
  RoleRecord,
  UserRecord,
} from "@/types/domain";

type AdminTab = "overview" | "rbac" | "audit";

interface ChapelReportRow {
  chapelCode: string;
  chapelName: string;
  capacity: number;
  dailyRate: number;
  status: string;
  activeCaseNumber: string;
  totalAssignedCases: number;
  bookedHours: number;
  estimatedFacilityValue: number;
}

const ACTOR_OPTIONS: readonly ActorCode[] = [
  "ACT-01",
  "ACT-02",
  "ACT-03",
  "ACT-04",
  "ACT-05",
];

function fmtPhp(val: number): string {
  return `₱${val.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;
}

export function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  const [users, setUsers] = useState<UserRecord[]>([]);
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [orders, setOrders] = useState<PurchaseOrderRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [chapelRows, setChapelRows] = useState<ChapelReportRow[]>([]);
  const [totalRevenue, setTotalRevenue] = useState(0);

  // Provision user form
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newMobile, setNewMobile] = useState("");
  const [newActor, setNewActor] = useState<ActorCode>("ACT-02");
  const [newPassword, setNewPassword] = useState("EternaCare@2026");

  // Role permission editor
  const [rolePermInputs, setRolePermInputs] = useState<Record<number, string>>({});

  // Audit filters
  const [auditSearch, setAuditSearch] = useState("");
  const [auditActor, setAuditActor] = useState("");

  const loadAll = useCallback(async () => {
    try {
      const aQs = new URLSearchParams();
      if (auditSearch.trim()) aQs.set("search", auditSearch.trim());
      if (auditActor) aQs.set("actorCode", auditActor);
      const aQuery = aQs.toString() ? `?${aQs.toString()}` : "";

      const [uRes, poRes, aRes, chRes, sRes] = await Promise.all([
        fetch("/api/users", { cache: "no-store" }),
        fetch("/api/purchase-orders", { cache: "no-store" }),
        fetch(`/api/audit-logs${aQuery}`, { cache: "no-store" }),
        fetch("/api/reports/chapels", { cache: "no-store" }),
        fetch("/api/reports/sales", { cache: "no-store" }),
      ]);
      if (uRes.ok) {
        const d = (await uRes.json()) as { users: UserRecord[]; roles: RoleRecord[] };
        setUsers(d.users || []);
        setRoles(d.roles || []);
        setRolePermInputs((prev) => {
          const next = { ...prev };
          for (const r of d.roles || []) {
            if (next[r.roleId] === undefined) next[r.roleId] = r.permissions.join(", ");
          }
          return next;
        });
      }
      if (poRes.ok) {
        const d = (await poRes.json()) as { purchaseOrders: PurchaseOrderRecord[] };
        setOrders(d.purchaseOrders || []);
      }
      if (aRes.ok) {
        const d = (await aRes.json()) as { logs: AuditLogRecord[] };
        setAuditLogs(d.logs || []);
      }
      if (chRes.ok) {
        const d = (await chRes.json()) as { rows: ChapelReportRow[] };
        setChapelRows(d.rows || []);
      }
      if (sRes.ok) {
        const d = (await sRes.json()) as { summary: { totalRevenue: number } };
        setTotalRevenue(d.summary?.totalRevenue ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, [auditSearch, auditActor]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useDatabaseSync(loadAll);

  async function handlePoDecision(poId: number, approvalStatus: "APPROVED" | "ON_HOLD") {
    const res = await fetch(`/api/purchase-orders/${poId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approvalStatus }),
    });
    if (res.ok) {
      setNotice(`Purchase Order #${poId} marked as ${approvalStatus}.`);
      emitDatabaseSync("orders");
      await loadAll();
    }
  }

  async function handleProvisionUser(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: newName,
        email: newEmail,
        mobileNo: newMobile || null,
        actorCode: newActor,
        password: newPassword,
      }),
    });
    const d = (await res.json()) as { ok: boolean; error?: string; user?: UserRecord };
    if (!res.ok || !d.ok) {
      setNotice(d.error || "Unable to provision user.");
      return;
    }
    setNewName("");
    setNewEmail("");
    setNewMobile("");
    setNotice(`Provisioned ${d.user?.fullName} (${d.user?.actorCode}) in MySQL.`);
    await loadAll();
  }

  async function handleUpdateUser(userId: number, patch: { isActive?: boolean; actorCode?: ActorCode }) {
    const res = await fetch(`/api/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const d = (await res.json()) as { ok: boolean; error?: string };
    if (!res.ok || !d.ok) {
      setNotice(d.error || "User update rejected.");
      return;
    }
    setNotice(`Updated user #${userId} in MySQL.`);
    await loadAll();
  }

  async function handleSaveRolePermissions(roleId: number) {
    const raw = rolePermInputs[roleId] || "";
    const permissions = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await fetch("/api/roles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roleId, permissions }),
    });
    if (res.ok) {
      setNotice(`Updated role #${roleId} permissions in MySQL.`);
      await loadAll();
    }
  }

  const pendingPoCount = orders.filter((o) => o.approvalStatus === "PENDING_APPROVAL").length;

  return (
    <div className="flex flex-col gap-6">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">VERIFIED REVENUE</p>
          <p className="mt-2 font-serif text-[28px] font-semibold tabular-nums text-[#062f58]">
            {fmtPhp(totalRevenue)}
          </p>
          <p className="mt-1 font-sans text-[12px] text-[#309a62]">Live MySQL Payments Sum</p>
        </div>
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">PENDING PO APPROVALS</p>
          <p className="mt-2 font-serif text-[28px] font-semibold text-[#062f58]">{pendingPoCount}</p>
          <p className="mt-1 font-sans text-[12px] text-[#475569]">{orders.length} total POs</p>
        </div>
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">ACTIVE RBAC ACCOUNTS</p>
          <p className="mt-2 font-serif text-[28px] font-semibold text-[#062f58]">
            {users.filter((u) => u.isActive).length} / {users.length}
          </p>
          <p className="mt-1 font-sans text-[12px] text-[#309a62]">5-Actor Server RBAC</p>
        </div>
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">AUDIT TRAIL EVENTS</p>
          <p className="mt-2 font-serif text-[28px] font-semibold text-[#062f58]">{auditLogs.length}</p>
          <p className="mt-1 font-sans text-[12px] text-[#475569]">R.A. 10173 Immutable Log</p>
        </div>
      </section>

      {notice && (
        <div className="no-print flex items-center justify-between rounded-[12px] border border-[#309a62]/45 bg-[#309a62]/10 px-4 py-3 font-sans text-[13.5px] font-medium text-[#062f58]">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="cursor-pointer font-bold">
            ✕
          </button>
        </div>
      )}

      <div className="no-print flex flex-wrap gap-2 rounded-[14px] border border-[#a0dbf3]/80 bg-white p-2">
        {(
          [
            { id: "overview", label: "Executive Overview & Chapel Utilization" },
            { id: "rbac", label: "Users, Roles & Permissions" },
            { id: "audit", label: "R.A. 10173 Audit Trail" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`cursor-pointer rounded-[10px] px-4 py-2 font-sans text-[13px] font-semibold ${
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

      {/* TAB 1: OVERVIEW & CHAPEL UTILIZATION */}
      {!loading && activeTab === "overview" && (
        <div className="flex flex-col gap-6">
          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
              <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
                Menzi 4-Chapel Utilization Report
              </h2>
              <div className="no-print flex gap-2">
                <button
                  type="button"
                  onClick={() => window.open("/api/reports/chapels?format=csv", "_self")}
                  className="inline-flex h-[36px] cursor-pointer items-center rounded-[8px] bg-[#062f58] px-3.5 font-sans text-[12.5px] font-semibold text-white"
                >
                  Export Chapel CSV
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex h-[36px] cursor-pointer items-center rounded-[8px] border border-[#a0dbf3] px-3.5 font-sans text-[12.5px] font-semibold text-[#062f58]"
                >
                  Print
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left font-sans text-[13px]">
                <thead>
                  <tr className="border-b border-[#a0dbf3] bg-[#a0dbf3]/15 text-[11px] font-semibold text-[#062f58]">
                    <th className="p-2.5">CHAPEL</th>
                    <th className="p-2.5">STATUS</th>
                    <th className="p-2.5">ACTIVE CASE</th>
                    <th className="p-2.5">TOTAL CASES</th>
                    <th className="p-2.5">BOOKED HRS</th>
                    <th className="p-2.5">EST. VALUE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#a0dbf3]/40">
                  {chapelRows.map((ch) => (
                    <tr key={ch.chapelCode}>
                      <td className="p-2.5 font-semibold text-[#062f58]">
                        {ch.chapelName} (Cap {ch.capacity})
                      </td>
                      <td className="p-2.5 font-mono text-[11.5px]">{ch.status}</td>
                      <td className="p-2.5 font-mono text-[12px] text-[#0a5b91]">{ch.activeCaseNumber}</td>
                      <td className="p-2.5">{ch.totalAssignedCases}</td>
                      <td className="p-2.5">{ch.bookedHours}h</td>
                      <td className="p-2.5 font-semibold tabular-nums">{fmtPhp(ch.estimatedFacilityValue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
            <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
              Purchase Order Approvals
            </h2>
            <div className="mt-3 flex flex-col gap-2.5">
              {orders.map((po) => (
                <div key={po.poId} className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#a0dbf3]/75 px-4 py-3 font-sans text-[13px]">
                  <div>
                    <span className="font-mono font-bold text-[#062f58]">{po.poNumber}</span> · {po.supplierName} ·{" "}
                    <strong>{fmtPhp(po.totalCost)}</strong>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#a0dbf3]/30 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#062f58]">
                      {po.approvalStatus}
                    </span>
                    {po.approvalStatus !== "APPROVED" && (
                      <button
                        type="button"
                        onClick={() => handlePoDecision(po.poId, "APPROVED")}
                        className="cursor-pointer rounded-[8px] bg-[#309a62] px-3 py-1 text-[12px] font-semibold text-white"
                      >
                        Approve
                      </button>
                    )}
                    {po.approvalStatus === "PENDING_APPROVAL" && (
                      <button
                        type="button"
                        onClick={() => handlePoDecision(po.poId, "ON_HOLD")}
                        className="cursor-pointer rounded-[8px] border border-[#062f58]/30 px-3 py-1 text-[12px] font-semibold text-[#062f58]"
                      >
                        Hold
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: USERS & RBAC */}
      {!loading && activeTab === "rbac" && (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr]">
            <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
              <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
                EternaCare User Directory ({users.length})
              </h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left font-sans text-[13px]">
                  <thead>
                    <tr className="border-b border-[#a0dbf3] bg-[#a0dbf3]/15 text-[11px] font-semibold text-[#062f58]">
                      <th className="p-2.5">USER</th>
                      <th className="p-2.5">ROLE</th>
                      <th className="p-2.5">STATUS</th>
                      <th className="p-2.5">ACTION</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#a0dbf3]/40">
                    {users.map((u) => (
                      <tr key={u.userId}>
                        <td className="p-2.5">
                          <p className="font-semibold text-[#062f58]">{u.fullName}</p>
                          <p className="text-[12px] text-[#475569]">{u.email}</p>
                        </td>
                        <td className="p-2.5">
                          <select
                            value={u.actorCode}
                            onChange={(e) =>
                              handleUpdateUser(u.userId, { actorCode: e.target.value as ActorCode })
                            }
                            className="h-[32px] rounded-[7px] border border-[#a0dbf3] bg-white px-2 font-mono text-[11.5px]"
                          >
                            {ACTOR_OPTIONS.map((code) => (
                              <option key={code} value={code}>{code}</option>
                            ))}
                          </select>
                        </td>
                        <td className="p-2.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-bold ${
                              u.isActive
                                ? "bg-[#309a62]/15 text-[#309a62]"
                                : "bg-[#a0dbf3]/35 text-[#062f58]"
                            }`}
                          >
                            {u.isActive ? "ACTIVE" : "DISABLED"}
                          </span>
                        </td>
                        <td className="p-2.5">
                          <button
                            type="button"
                            onClick={() => handleUpdateUser(u.userId, { isActive: !u.isActive })}
                            className="cursor-pointer rounded-[7px] border border-[#0a5b91]/40 px-2.5 py-1 text-[11.5px] font-semibold text-[#062f58] hover:bg-[#a0dbf3]/20"
                          >
                            {u.isActive ? "Suspend" : "Activate"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
              <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
                Provision Staff / User Account
              </h2>
              <form onSubmit={handleProvisionUser} className="mt-3 flex flex-col gap-2.5 font-sans text-[13px]">
                <input required placeholder="Full Name" value={newName} onChange={(e) => setNewName(e.target.value)} className="h-[38px] rounded-[8px] border border-[#94a3b8] px-3" />
                <input required type="email" placeholder="Work Email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} className="h-[38px] rounded-[8px] border border-[#94a3b8] px-3" />
                <input placeholder="Mobile Number" value={newMobile} onChange={(e) => setNewMobile(e.target.value)} className="h-[38px] rounded-[8px] border border-[#94a3b8] px-3" />
                <select value={newActor} onChange={(e) => setNewActor(e.target.value as ActorCode)} className="h-[38px] rounded-[8px] border border-[#94a3b8] bg-white px-3 font-mono">
                  {roles.map((r) => (
                    <option key={r.roleId} value={r.actorCode}>
                      {r.actorCode} — {r.roleName}
                    </option>
                  ))}
                </select>
                <input required minLength={8} placeholder="Initial Password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="h-[38px] rounded-[8px] border border-[#94a3b8] px-3 font-mono" />
                <button type="submit" className="mt-1 h-[40px] cursor-pointer rounded-[9px] bg-[#062f58] font-semibold text-white hover:bg-[#0a5b91]">
                  Create Account in MySQL
                </button>
              </form>
            </section>
          </div>

          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
            <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
              Role Permission Policies (5 Actors)
            </h2>
            <div className="mt-3 flex flex-col gap-3">
              {roles.map((r) => (
                <div key={r.roleId} className="flex flex-col gap-2 rounded-[12px] border border-[#a0dbf3]/70 p-3.5 md:flex-row md:items-center">
                  <div className="w-[220px] shrink-0">
                    <p className="font-mono text-[12px] font-bold text-[#062f58]">{r.actorCode}</p>
                    <p className="font-sans text-[13px] font-semibold text-[#0a5b91]">{r.roleName}</p>
                  </div>
                  <input
                    type="text"
                    value={rolePermInputs[r.roleId] ?? r.permissions.join(", ")}
                    onChange={(e) =>
                      setRolePermInputs((prev) => ({ ...prev, [r.roleId]: e.target.value }))
                    }
                    className="h-[36px] flex-1 rounded-[8px] border border-[#94a3b8] px-3 font-mono text-[12px]"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveRolePermissions(r.roleId)}
                    className="h-[36px] cursor-pointer rounded-[8px] bg-[#062f58] px-4 font-sans text-[12px] font-semibold text-white"
                  >
                    Save
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: AUDIT LOGS */}
      {!loading && activeTab === "audit" && (
        <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <div className="no-print flex flex-wrap gap-2">
              <input
                type="search"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Search action, table, actor..."
                className="h-[36px] rounded-[8px] border border-[#a0dbf3] px-3 text-[13px]"
              />
              <select
                value={auditActor}
                onChange={(e) => setAuditActor(e.target.value)}
                className="h-[36px] rounded-[8px] border border-[#a0dbf3] bg-white px-2.5 font-mono text-[12px]"
              >
                <option value="">All Actors</option>
                {ACTOR_OPTIONS.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
            <div className="no-print flex gap-2">
              <button
                type="button"
                onClick={() => window.open("/api/reports/audit?format=csv", "_self")}
                className="inline-flex h-[36px] cursor-pointer items-center rounded-[8px] bg-[#062f58] px-3.5 font-sans text-[12.5px] font-semibold text-white"
              >
                Export Audit CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-[36px] cursor-pointer items-center rounded-[8px] border border-[#a0dbf3] px-3.5 font-sans text-[12.5px] font-semibold text-[#062f58]"
              >
                Print Audit Log
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left font-sans text-[12.5px]">
              <thead>
                <tr className="border-b border-[#a0dbf3] bg-[#a0dbf3]/15 text-[11px] font-semibold text-[#062f58]">
                  <th className="p-2.5">TIMESTAMP</th>
                  <th className="p-2.5">ACTOR</th>
                  <th className="p-2.5">ACTION</th>
                  <th className="p-2.5">ENTITY / REF</th>
                  <th className="p-2.5">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#a0dbf3]/35">
                {auditLogs.map((l) => (
                  <tr key={l.logId}>
                    <td className="p-2.5 font-mono text-[11.5px] text-[#475569]">{l.createdAt}</td>
                    <td className="p-2.5">
                      <span className="rounded bg-[#a0dbf3]/30 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#062f58]">
                        {l.actorCode}
                      </span>{" "}
                      {l.actorName}
                    </td>
                    <td className="p-2.5 font-mono font-semibold text-[#0a5b91]">{l.actionCode}</td>
                    <td className="p-2.5 font-mono text-[11.5px]">
                      {l.entityTable} / {l.entityRef}
                    </td>
                    <td className="p-2.5 font-mono text-[11.5px] text-[#475569]">{l.ipAddress}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
