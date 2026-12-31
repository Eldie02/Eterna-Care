"use client";

import { useState } from "react";
import {
  CLOUD_GATEWAYS,
  INITIAL_PURCHASE_ORDERS,
  formatPhp,
  type CloudGateway,
  type SupplierPurchaseOrder,
} from "@/lib/workspace-data";

type IntegrationTab = "gateways" | "suppliers";

interface PingTrace {
  id: string;
  gatewayName: string;
  timestamp: string;
  payload: string;
}

const SAMPLE_PO_CSV = `po_number,supplier_name,sku,qty,unit_cost_php,expected_delivery
PO-2026-0095,Mindanao Stone & Granite Works,GRV-GRN-01,6,5700.00,2027-01-02
PO-2026-0094,Davao Hardwood Casket Artisans,CSK-NAR-03,3,36000.00,2027-01-04
PO-2026-0094,Davao Hardwood Casket Artisans,CSK-MAH-01,2,20000.00,2027-01-04`;

export function IntegrationsDashboard() {
  const [activeTab, setActiveTab] = useState<IntegrationTab>("gateways");
  const [orders, setOrders] = useState<SupplierPurchaseOrder[]>([
    ...INITIAL_PURCHASE_ORDERS,
  ]);
  const [traces, setTraces] = useState<PingTrace[]>([
    {
      id: "TR-01",
      gatewayName: "PayMongo Checkout API v2",
      timestamp: "30 Dec 2026 · 01:18:42 UTC+8",
      payload: JSON.stringify(CLOUD_GATEWAYS[0].sampleResponse, null, 2),
    },
  ]);
  const [pingSeq, setPingSeq] = useState(2);
  const [csvValidated, setCsvValidated] = useState(false);

  const avgLatency = Math.round(
    CLOUD_GATEWAYS.reduce((s, g) => s + g.avgLatencyMs, 0) /
      CLOUD_GATEWAYS.length
  );

  function handleTestPing(gw: CloudGateway) {
    const traceId = `TR-${String(pingSeq).padStart(2, "0")}`;
    setPingSeq((prev) => prev + 1);
    const newTrace: PingTrace = {
      id: traceId,
      gatewayName: `${gw.name} ${gw.version}`,
      timestamp: "30 Dec 2026 · Live Sandbox Ping",
      payload: JSON.stringify(
        {
          ...gw.sampleResponse,
          endpoint: gw.endpoint,
          latency_ms: gw.avgLatencyMs,
          tls: "TLS 1.3",
        },
        null,
        2
      ),
    };
    setTraces((prev) => [newTrace, ...prev.slice(0, 4)]);
  }

  function handleMarkDelivered(poNumber: string) {
    setOrders((prev) =>
      prev.map((po) =>
        po.poNumber === poNumber ? { ...po, deliveryStatus: "Delivered" } : po
      )
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* KPI Cards */}
      <section aria-label="Integration health metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5 shadow-[0_6px_20px_rgba(6,47,88,0.04)]">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">
            CLOUD REST GATEWAYS
          </p>
          <p className="mt-2 font-serif text-[32px] font-semibold leading-none tabular-nums text-[#062f58]">
            {CLOUD_GATEWAYS.length} / {CLOUD_GATEWAYS.length}
          </p>
          <p className="mt-2 font-sans text-[12.5px] font-medium text-[#309a62]">
            All HTTPS TLS 1.3 operational
          </p>
        </div>

        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5 shadow-[0_6px_20px_rgba(6,47,88,0.04)]">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">
            AVG API LATENCY
          </p>
          <p className="mt-2 font-serif text-[32px] font-semibold leading-none tabular-nums text-[#062f58]">
            {avgLatency} ms
          </p>
          <p className="mt-2 font-sans text-[12.5px] text-[#475569]">
            REST + PHP Wrapper / Glue Layer
          </p>
        </div>

        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5 shadow-[0_6px_20px_rgba(6,47,88,0.04)]">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">
            SUPPLIER CHANNELS
          </p>
          <p className="mt-2 font-serif text-[32px] font-semibold leading-none tabular-nums text-[#062f58]">
            3 Modes
          </p>
          <p className="mt-2 font-sans text-[12.5px] text-[#475569]">
            Portal · Structured CSV · Email PO
          </p>
        </div>

        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5 shadow-[0_6px_20px_rgba(6,47,88,0.04)]">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">
            NIGHTLY ETL WAREHOUSE
          </p>
          <p className="mt-2 font-serif text-[26px] font-semibold leading-none text-[#062f58]">
            02:00 UTC+8
          </p>
          <p className="mt-2 font-sans text-[12.5px] font-medium text-[#309a62]">
            OLTP → Analytics snapshot OK
          </p>
        </div>
      </section>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="External integration consoles"
        className="inline-flex w-fit flex-wrap gap-1.5 rounded-[12px] border border-[#a0dbf3]/85 bg-white p-1.5"
      >
        {(
          [
            { id: "gateways", label: "Cloud API Gateways & Webhook Inspector" },
            { id: "suppliers", label: "Regional Supplier Portal & CSV Import" },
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

      {/* TAB 1: Cloud API Gateways + Live Webhook Trace */}
      {activeTab === "gateways" && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.35fr_1fr]">
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {CLOUD_GATEWAYS.map((gw) => (
              <article
                key={gw.id}
                className="flex flex-col justify-between rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5 shadow-[0_8px_24px_rgba(6,47,88,0.04)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-[11px] font-semibold text-[#0a5b91]">
                        REST API · {gw.version}
                      </p>
                      <h2 className="mt-0.5 font-serif text-[18px] font-semibold text-[#062f58]">
                        {gw.name}
                      </h2>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#309a62]/45 bg-[#309a62]/12 px-2.5 py-0.5 font-sans text-[11px] font-semibold text-[#062f58]">
                      <span className="size-[6px] rounded-full bg-[#309a62]" />
                      {gw.status}
                    </span>
                  </div>

                  <p className="mt-2.5 font-sans text-[12.5px] leading-[1.55] text-[#475569]">
                    {gw.purpose}
                  </p>

                  <div className="mt-3.5 rounded-[10px] border border-[#a0dbf3]/65 bg-[#a0dbf3]/14 px-3 py-2 font-mono text-[11px] text-[#062f58]">
                    <p className="truncate font-semibold text-[#0a5b91]">{gw.endpoint}</p>
                    <p className="mt-0.5 text-[#475569]">{gw.authScheme}</p>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2 text-center font-sans">
                    <div className="rounded-[8px] bg-[#a0dbf3]/15 py-1.5">
                      <p className="text-[10.5px] text-[#475569]">Uptime</p>
                      <p className="font-mono text-[12px] font-bold text-[#062f58]">
                        {gw.uptimePct}
                      </p>
                    </div>
                    <div className="rounded-[8px] bg-[#a0dbf3]/15 py-1.5">
                      <p className="text-[10.5px] text-[#475569]">Latency</p>
                      <p className="font-mono text-[12px] font-bold text-[#062f58]">
                        {gw.avgLatencyMs}ms
                      </p>
                    </div>
                    <div className="rounded-[8px] bg-[#a0dbf3]/15 py-1.5">
                      <p className="text-[10.5px] text-[#475569]">24h Calls</p>
                      <p className="font-mono text-[12px] font-bold text-[#062f58]">
                        {gw.dailyEvents}
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleTestPing(gw)}
                  className="mt-4 inline-flex h-[38px] w-full cursor-pointer items-center justify-center rounded-[9px] bg-[#062f58] font-sans text-[12.5px] font-semibold text-white transition-colors hover:bg-[#0a5b91]"
                >
                  Send Sandbox Ping →
                </button>
              </article>
            ))}
          </section>

          {/* Live JSON Webhook & Gateway Inspector */}
          <aside className="overflow-hidden rounded-[18px] border border-[#0a5b91]/40 bg-[#062f58] text-white shadow-[0_14px_34px_rgba(6,47,88,0.18)]">
            <div className="flex items-center justify-between border-b border-[#0a5b91]/60 px-5 py-4">
              <div>
                <p className="font-mono text-[11px] font-semibold text-[#74d0ea]">
                  PHP WRAPPER &amp; GLUE CODE MONITOR
                </p>
                <h2 className="mt-0.5 font-serif text-[18px] font-semibold text-white">
                  Live Gateway Response Trace
                </h2>
              </div>
              <span className="rounded-full bg-[#74d0ea]/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#74d0ea]">
                JSON · HTTPS
              </span>
            </div>

            <div className="flex max-h-[520px] flex-col gap-3 overflow-y-auto p-5">
              {traces.map((tr) => (
                <div
                  key={tr.id}
                  className="overflow-hidden rounded-[12px] border border-[#0a5b91]/70 bg-[#0a5b91]/25"
                >
                  <div className="flex items-center justify-between border-b border-[#0a5b91]/50 px-3.5 py-2 font-mono text-[11px]">
                    <span className="font-semibold text-white">{tr.gatewayName}</span>
                    <span className="text-[#74d0ea]">{tr.timestamp}</span>
                  </div>
                  <pre className="overflow-x-auto p-3.5 font-mono text-[11.5px] leading-[1.5] text-[#a0dbf3]">
                    {tr.payload}
                  </pre>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* TAB 2: Regional Suppliers (Non-API Hybrid Modes: Portal, CSV, Email PO) */}
      {activeTab === "suppliers" && (
        <div className="flex flex-col gap-6">
          <section className="overflow-hidden rounded-[18px] border border-[#a0dbf3]/80 bg-white shadow-[0_8px_24px_rgba(6,47,88,0.04)]">
            <div className="border-b border-[#a0dbf3]/60 px-6 py-4">
              <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
                Regional Supplier Coordination &amp; Delivery Tracking
              </h2>
              <p className="font-sans text-[13px] text-[#475569]">
                Because regional Mati &amp; Davao suppliers rarely expose public REST APIs, EternaCare supports Web Portal, Structured CSV Import, and Secure Email POs.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left font-sans text-[13.5px]">
                <thead>
                  <tr className="border-b border-[#a0dbf3]/60 bg-[#a0dbf3]/15 text-[11.5px] font-semibold text-[#062f58]">
                    <th scope="col" className="px-5 py-3">PO NUMBER</th>
                    <th scope="col" className="px-4 py-3">SUPPLIER</th>
                    <th scope="col" className="px-4 py-3">INTEGRATION MODE</th>
                    <th scope="col" className="px-4 py-3">DELIVERY ETA</th>
                    <th scope="col" className="px-4 py-3 text-right">VALUE</th>
                    <th scope="col" className="px-5 py-3 text-right">FULFILLMENT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#a0dbf3]/45">
                  {orders.map((po) => (
                    <tr key={po.poNumber} className="hover:bg-[#a0dbf3]/10">
                      <td className="whitespace-nowrap px-5 py-3.5 font-mono text-[12.5px] font-semibold text-[#0a5b91]">
                        {po.poNumber}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#062f58]">{po.supplierName}</p>
                        <p className="text-[12px] text-[#475569]">{po.itemSummary}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex whitespace-nowrap rounded-full border border-[#74d0ea] bg-[#a0dbf3]/25 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#062f58]">
                          {po.integrationMode}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[12px] text-[#475569]">
                        {po.expectedDelivery}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums text-[#062f58]">
                        {formatPhp(po.totalCost)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        {po.deliveryStatus === "Delivered" ? (
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#309a62]/45 bg-[#309a62]/12 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#062f58]">
                            <span className="size-[6px] rounded-full bg-[#309a62]" />
                            Delivered ✓
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleMarkDelivered(po.poNumber)}
                            className="inline-flex cursor-pointer items-center whitespace-nowrap rounded-[8px] bg-[#062f58] px-3 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#309a62]"
                          >
                            Confirm Delivery · {po.deliveryStatus}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Structured CSV Import Schema Card */}
          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-6 shadow-[0_8px_24px_rgba(6,47,88,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-[19px] font-semibold text-[#062f58]">
                  Structured CSV Supplier PO Batch Template
                </h2>
                <p className="font-sans text-[13px] text-[#475569]">
                  Validated before bulk ingestion into MySQL `purchase_orders` &amp; `purchase_order_items`.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCsvValidated(true)}
                className="inline-flex h-[40px] cursor-pointer items-center justify-center rounded-[9px] bg-[#0a5b91] px-4 font-sans text-[13px] font-semibold text-white transition-colors hover:bg-[#062f58]"
              >
                {csvValidated ? "CSV Schema Validated (3 Rows OK) ✓" : "Validate Sample CSV Batch"}
              </button>
            </div>
            <pre className="mt-4 overflow-x-auto rounded-[12px] border border-[#0a5b91]/30 bg-[#062f58] p-4 font-mono text-[12px] leading-[1.6] text-[#a0dbf3]">
              {SAMPLE_PO_CSV}
            </pre>
          </section>
        </div>
      )}
    </div>
  );
}
