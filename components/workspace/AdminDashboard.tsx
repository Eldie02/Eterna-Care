"use client";

import { useState } from "react";
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_PURCHASE_ORDERS,
  INITIAL_RBAC_USERS,
  MONTHLY_REVENUE_SERIES,
  PACKAGE_MIX_SHARES,
  formatPhp,
  type AuditLogEntry,
  type RbacUser,
  type SupplierPurchaseOrder,
} from "@/lib/workspace-data";

type AdminTab = "overview" | "approvals" | "rbac";

export function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [purchaseOrders, setPurchaseOrders] = useState<SupplierPurchaseOrder[]>(
    [...INITIAL_PURCHASE_ORDERS]
  );
  const [users, setUsers] = useState<RbacUser[]>([...INITIAL_RBAC_USERS]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([
    ...INITIAL_AUDIT_LOGS,
  ]);
  const [notice, setNotice] = useState<string | null>(null);

  const dec = MONTHLY_REVENUE_SERIES[MONTHLY_REVENUE_SERIES.length - 1];
  const decActual = dec.atNeed + dec.preNeed + dec.memorials;
  const decVsTargetPct = (((decActual - dec.target) / dec.target) * 100).toFixed(1);
  const pendingPoCount = purchaseOrders.filter(
    (po) => po.approvalStatus === "Pending Approval"
  ).length;
  const activeUsersCount = users.filter((u) => u.active).length;
  const totalMixCases = PACKAGE_MIX_SHARES.reduce((s, p) => s + p.cases, 0);
  const chartMax = Math.max(
    ...MONTHLY_REVENUE_SERIES.map((d) =>
      Math.max(d.atNeed + d.preNeed + d.memorials, d.target)
    )
  );

  function appendAudit(action: string, entity: string) {
    const nextId = 9905 + (auditLogs.length - INITIAL_AUDIT_LOGS.length);
    setAuditLogs((prev) => [
      {
        id: `AUD-${nextId}`,
        timestamp: "30 Dec 2026 · Just now",
        actor: "Clarissa Lim",
        roleCode: "ACT-04",
        action,
        entity,
        ipAddress: "192.168.10.11",
      },
      ...prev,
    ]);
  }

  function handlePoDecision(
    poNumber: string,
    decision: "Approved" | "On Hold"
  ) {
    setPurchaseOrders((prev) =>
      prev.map((po) =>
        po.poNumber === poNumber
          ? {
              ...po,
              approvalStatus: decision,
              deliveryStatus:
                decision === "Approved" ? "Dispatched" : "Awaiting PO",
            }
          : po
      )
    );
    appendAudit(
      decision === "Approved" ? "PO_APPROVED" : "PO_PLACED_ON_HOLD",
      `purchase_orders / ${poNumber}`
    );
    setNotice(
      `Purchase Order ${poNumber} marked as ${decision}. Action recorded in R.A. 10173 audit trail.`
    );
  }

  function handleToggleUser(userId: string) {
    const target = users.find((u) => u.id === userId);
    if (!target || target.id === "USR-01") return;
    const nextState = !target.active;
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, active: nextState } : u))
    );
    appendAudit(
      nextState ? "RBAC_USER_ENABLED" : "RBAC_USER_SUSPENDED",
      `users / ${target.email}`
    );
    setNotice(
      `RBAC account ${target.name} (${target.actorCode}) set to ${
        nextState ? "Active" : "Suspended"
      }.`
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Executive KPI Strip */}
      <section aria-label="Executive key metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5 shadow-[0_6px_20px_rgba(6,47,88,0.04)]">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">
            DEC REVENUE (SAMPLE)
          </p>
          <p className="mt-2 font-serif text-[28px] font-semibold leading-none tabular-nums text-[#062f58]">
            {formatPhp(decActual)}
          </p>
          <p className="mt-2 font-sans text-[12.5px] font-medium text-[#309a62]">
            +{decVsTargetPct}% vs ₱620k monthly target
          </p>
        </div>

        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5 shadow-[0_6px_20px_rgba(6,47,88,0.04)]">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">
            PENDING PO APPROVALS
          </p>
          <p className="mt-2 font-serif text-[32px] font-semibold leading-none tabular-nums text-[#062f58]">
            {pendingPoCount}
          </p>
          <p className="mt-2 font-sans text-[12.5px] text-[#475569]">
            {purchaseOrders.length} total regional supplier POs
          </p>
        </div>

        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5 shadow-[0_6px_20px_rgba(6,47,88,0.04)]">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">
            ACTIVE RBAC ACCOUNTS
          </p>
          <p className="mt-2 font-serif text-[32px] font-semibold leading-none tabular-nums text-[#062f58]">
            {activeUsersCount} / {users.length}
          </p>
          <p className="mt-2 font-sans text-[12.5px] text-[#475569]">
            5-Actor role scoping enforced
          </p>
        </div>

        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5 shadow-[0_6px_20px_rgba(6,47,88,0.04)]">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">
            R.A. 10173 AUDIT LOGS
          </p>
          <p className="mt-2 font-serif text-[32px] font-semibold leading-none tabular-nums text-[#062f58]">
            {auditLogs.length}
          </p>
          <p className="mt-2 font-sans text-[12.5px] font-medium text-[#309a62]">
            Immutable append-only trail
          </p>
        </div>
      </section>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Admin console modules"
        className="inline-flex w-fit flex-wrap gap-1.5 rounded-[12px] border border-[#a0dbf3]/85 bg-white p-1.5"
      >
        {(
          [
            { id: "overview", label: "Executive Analytics & Mix" },
            { id: "approvals", label: `Supplier PO Approvals (${pendingPoCount})` },
            { id: "rbac", label: "5-Role RBAC & Audit Logs" },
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

      {notice && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-[14px] border border-[#309a62]/45 bg-[#309a62]/10 px-4 py-3 font-sans text-[13.5px] text-[#062f58]"
        >
          <p className="font-medium">{notice}</p>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="shrink-0 cursor-pointer text-[12px] font-semibold text-[#0a5b91] hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: Executive Analytics & Package Mix */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr]">
          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-6 shadow-[0_8px_24px_rgba(6,47,88,0.04)]">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
                  Revenue Performance vs. Monthly Target
                </h2>
                <p className="font-sans text-[13px] text-[#475569]">
                  Planning estimates in PHP · Actual total bars vs. Healthcare Green target markers.
                </p>
              </div>
              <div className="flex gap-3 font-sans text-[12px] font-medium text-[#062f58]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-[10px] rounded-xs bg-[#0a5b91]" /> Actual
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-[3px] w-[14px] rounded bg-[#309a62]" /> Target
                </span>
              </div>
            </div>

            <div className="mt-5 overflow-x-auto">
              <svg
                role="img"
                aria-label="Revenue versus monthly target chart from July to December"
                viewBox="0 0 600 236"
                className="h-[236px] w-full min-w-[460px]"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((r) => {
                  const y = 196 - r * 164;
                  return (
                    <g key={r}>
                      <line
                        x1="54"
                        y1={y}
                        x2="585"
                        y2={y}
                        stroke="#A0DBF3"
                        strokeOpacity="0.55"
                        strokeDasharray={r === 0 ? undefined : "4 4"}
                      />
                      <text
                        x="46"
                        y={y + 4}
                        textAnchor="end"
                        fontSize="10.5"
                        fill="#475569"
                        fontFamily="ui-monospace, monospace"
                      >
                        ₱{Math.round((chartMax * r) / 1000)}k
                      </text>
                    </g>
                  );
                })}
                {MONTHLY_REVENUE_SERIES.map((d, idx) => {
                  const total = d.atNeed + d.preNeed + d.memorials;
                  const scale = 164 / chartMax;
                  const barH = total * scale;
                  const barY = 196 - barH;
                  const targetY = 196 - d.target * scale;
                  const x = 82 + idx * 84;
                  const w = 44;
                  const beatTarget = total >= d.target;

                  return (
                    <g key={d.month}>
                      <rect
                        x={x}
                        y={barY}
                        width={w}
                        height={barH}
                        rx="6"
                        fill={beatTarget ? "#0A5B91" : "#062F58"}
                      />
                      <line
                        x1={x - 5}
                        y1={targetY}
                        x2={x + w + 5}
                        y2={targetY}
                        stroke="#309A62"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                      <text
                        x={x + w / 2}
                        y={barY - 7}
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="700"
                        fill="#062F58"
                        fontFamily="ui-monospace, monospace"
                      >
                        ₱{Math.round(total / 1000)}k
                      </text>
                      <text
                        x={x + w / 2}
                        y="218"
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="600"
                        fill="#062F58"
                        fontFamily="system-ui, sans-serif"
                      >
                        {d.month}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </section>

          {/* Service Package Mix (sums to 100%) */}
          <section className="flex flex-col justify-between rounded-[18px] border border-[#a0dbf3]/80 bg-white p-6 shadow-[0_8px_24px_rgba(6,47,88,0.04)]">
            <div>
              <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
                Service Package Tier Mix
              </h2>
              <p className="mt-1 font-sans text-[13px] text-[#475569]">
                Distribution across {totalMixCases} completed cases (total = 100%).
              </p>

              <div className="mt-5 flex flex-col gap-4">
                {PACKAGE_MIX_SHARES.map((tier) => (
                  <div key={tier.name}>
                    <div className="flex items-center justify-between font-sans text-[13.5px]">
                      <span className="font-semibold text-[#062f58]">{tier.name}</span>
                      <span className="font-mono text-[12.5px] font-semibold tabular-nums text-[#0a5b91]">
                        {tier.sharePct}% ({tier.cases})
                      </span>
                    </div>
                    <div className="mt-1.5 h-[10px] w-full overflow-hidden rounded-full bg-[#a0dbf3]/25">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${tier.sharePct}%`,
                          backgroundColor: tier.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 rounded-[12px] border border-[#a0dbf3]/75 bg-[#a0dbf3]/16 p-4 font-sans text-[12.5px] leading-[1.55] text-[#062f58]">
              <p className="font-semibold text-[#062f58]">
                Pre-Need Regulatory Boundary (R.A. 9829)
              </p>
              <p className="mt-0.5 text-[#475569]">
                EternaCare tracks administrative service contracts &amp; installment schedules for IC-authorized providers; it does not operate as an independent insurer.
              </p>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Supplier PO Approvals */}
      {activeTab === "approvals" && (
        <section className="overflow-hidden rounded-[18px] border border-[#a0dbf3]/80 bg-white shadow-[0_8px_24px_rgba(6,47,88,0.04)]">
          <div className="border-b border-[#a0dbf3]/60 px-6 py-4">
            <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
              Supplier Purchase Order Authorization Queue
            </h2>
            <p className="font-sans text-[13px] text-[#475569]">
              Approve or hold restock purchase orders initiated by Operations Staff (ACT-02).
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left font-sans text-[13.5px]">
              <thead>
                <tr className="border-b border-[#a0dbf3]/60 bg-[#a0dbf3]/15 text-[11.5px] font-semibold text-[#062f58]">
                  <th scope="col" className="px-5 py-3">PO NUMBER</th>
                  <th scope="col" className="px-4 py-3">SUPPLIER &amp; CHANNEL</th>
                  <th scope="col" className="px-4 py-3">ITEMS</th>
                  <th scope="col" className="px-4 py-3 text-right">TOTAL COST</th>
                  <th scope="col" className="px-4 py-3">STATUS</th>
                  <th scope="col" className="px-5 py-3 text-right">GM ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#a0dbf3]/45">
                {purchaseOrders.map((po) => (
                  <tr key={po.poNumber} className="hover:bg-[#a0dbf3]/10">
                    <td className="px-5 py-3.5 font-mono text-[12.5px] font-semibold text-[#0a5b91]">
                      {po.poNumber}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#062f58]">{po.supplierName}</p>
                      <p className="text-[12px] text-[#0a5b91]">{po.integrationMode}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-[#062f58]">{po.itemSummary}</p>
                      <p className="font-mono text-[11.5px] text-[#475569]">
                        ETA: {po.expectedDelivery}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-[#062f58]">
                      {formatPhp(po.totalCost)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${
                          po.approvalStatus === "Approved"
                            ? "border border-[#309a62]/45 bg-[#309a62]/12 text-[#062f58]"
                            : po.approvalStatus === "Pending Approval"
                              ? "bg-[#062f58] text-[#74d0ea]"
                              : "bg-[#a0dbf3]/35 text-[#062f58]"
                        }`}
                      >
                        {po.approvalStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex gap-2">
                        {po.approvalStatus !== "Approved" && (
                          <button
                            type="button"
                            onClick={() => handlePoDecision(po.poNumber, "Approved")}
                            className="cursor-pointer rounded-[8px] bg-[#309a62] px-3 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#062f58]"
                          >
                            Approve PO
                          </button>
                        )}
                        {po.approvalStatus !== "On Hold" && (
                          <button
                            type="button"
                            onClick={() => handlePoDecision(po.poNumber, "On Hold")}
                            className="cursor-pointer rounded-[8px] border border-[#a0dbf3] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#062f58] hover:border-[#0a5b91] hover:bg-[#a0dbf3]/20"
                          >
                            Hold
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: 5-Role RBAC & R.A. 10173 Audit Logs */}
      {activeTab === "rbac" && (
        <div className="flex flex-col gap-6">
          <section className="overflow-hidden rounded-[18px] border border-[#a0dbf3]/80 bg-white shadow-[0_8px_24px_rgba(6,47,88,0.04)]">
            <div className="border-b border-[#a0dbf3]/60 px-6 py-4">
              <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
                Role-Based Access Control (RBAC) Directory
              </h2>
              <p className="font-sans text-[13px] text-[#475569]">
                Least-privilege access aligned with EternaCare&apos;s 5-Actor model and R.A. 10173.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left font-sans text-[13.5px]">
                <thead>
                  <tr className="border-b border-[#a0dbf3]/60 bg-[#a0dbf3]/15 text-[11.5px] font-semibold text-[#062f58]">
                    <th scope="col" className="px-5 py-3">USER</th>
                    <th scope="col" className="px-4 py-3">ACTOR ROLE</th>
                    <th scope="col" className="px-4 py-3">SCOPED PERMISSIONS</th>
                    <th scope="col" className="px-4 py-3">STATUS</th>
                    <th scope="col" className="px-5 py-3 text-right">ACCESS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#a0dbf3]/45">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-[#a0dbf3]/10">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-[#062f58]">{u.name}</p>
                        <p className="font-mono text-[11.5px] text-[#475569]">{u.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-[#062f58] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#74d0ea]">
                          {u.actorCode}
                        </span>
                        <p className="mt-1 text-[12.5px] font-medium text-[#062f58]">
                          {u.roleTitle}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-[12.5px] text-[#475569]">
                        {u.permissionsSummary}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${
                            u.active
                              ? "border border-[#309a62]/45 bg-[#309a62]/12 text-[#062f58]"
                              : "bg-[#a0dbf3]/35 text-[#475569]"
                          }`}
                        >
                          <span
                            className={`size-[6px] rounded-full ${
                              u.active ? "bg-[#309a62]" : "bg-[#475569]"
                            }`}
                          />
                          {u.active ? "Active" : "Suspended"}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        {u.id === "USR-01" ? (
                          <span className="font-mono text-[11.5px] text-[#475569]">
                            Current GM
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleUser(u.id)}
                            className="cursor-pointer rounded-[8px] border border-[#a0dbf3] bg-white px-3 py-1 text-[12px] font-semibold text-[#062f58] hover:border-[#0a5b91] hover:bg-[#a0dbf3]/20"
                          >
                            {u.active ? "Suspend" : "Restore"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* R.A. 10173 Audit Log Table */}
          <section className="overflow-hidden rounded-[18px] border border-[#a0dbf3]/80 bg-white shadow-[0_8px_24px_rgba(6,47,88,0.04)]">
            <div className="border-b border-[#a0dbf3]/60 px-6 py-4">
              <h2 className="font-serif text-[19px] font-semibold text-[#062f58]">
                Immutable Security &amp; Data Privacy Audit Log
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] border-collapse text-left font-sans text-[13px]">
                <thead>
                  <tr className="border-b border-[#a0dbf3]/60 bg-[#a0dbf3]/15 text-[11.5px] font-semibold text-[#062f58]">
                    <th scope="col" className="px-5 py-3">TIMESTAMP</th>
                    <th scope="col" className="px-4 py-3">ACTOR</th>
                    <th scope="col" className="px-4 py-3">ACTION CODE</th>
                    <th scope="col" className="px-4 py-3">ENTITY RECORD</th>
                    <th scope="col" className="px-5 py-3 text-right">SOURCE IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#a0dbf3]/45">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#a0dbf3]/10">
                      <td className="px-5 py-3 font-mono text-[11.5px] text-[#475569]">
                        {log.timestamp}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#062f58]">
                        {log.actor}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-[#a0dbf3]/25 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#062f58]">
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[12px] text-[#0a5b91]">
                        {log.entity}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-[11.5px] text-[#475569]">
                        {log.ipAddress}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
