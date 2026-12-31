"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { emitDatabaseSync, useDatabaseSync } from "@/lib/utils/client-sync";
import type {
  MemorialProductRecord,
  ProductCategory,
  ProductMaterial,
  PurchaseOrderRecord,
  StockAdjustmentRecord,
  StockReasonCode,
  SupplierDeliveryRecord,
  SupplierIntegrationMode,
  SupplierRecord,
} from "@/types/domain";

type InvTab = "stock" | "suppliers" | "orders" | "reports";

const MANUAL_REASONS: readonly StockReasonCode[] = [
  "Transit Damage",
  "Spoilage",
  "Recount",
  "Inventory Correction",
  "Lost or Missing Item",
  "Other",
];

const DEFAULT_CSV = `sku,item_description,ordered_qty,unit_cost
CSK-NAR-03,Narra Heritage Hand-Carved Casket,2,36000
CSK-MAH-01,Classic Mahogany Casket,3,20000`;

function fmtPhp(val: number): string {
  return `₱${val.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;
}

export function InventoryProcurementDashboard() {
  const [activeTab, setActiveTab] = useState<InvTab>("stock");
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const [products, setProducts] = useState<MemorialProductRecord[]>([]);
  const [adjustments, setAdjustments] = useState<StockAdjustmentRecord[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const [orders, setOrders] = useState<PurchaseOrderRecord[]>([]);
  const [deliveries, setDeliveries] = useState<SupplierDeliveryRecord[]>([]);

  // TC-09 Stock Adjustment form
  const [adjProductId, setAdjProductId] = useState("");
  const [adjMovement, setAdjMovement] = useState<"STOCK_IN" | "STOCK_OUT" | "MANUAL_ADJUSTMENT">("MANUAL_ADJUSTMENT");
  const [adjQty, setAdjQty] = useState("-1");
  const [adjReason, setAdjReason] = useState<StockReasonCode>("Transit Damage");
  const [adjNotes, setAdjNotes] = useState("");

  // Add Product form
  const [prodSku, setProdSku] = useState("");
  const [prodName, setProdName] = useState("");
  const [prodCat, setProdCat] = useState<ProductCategory>("Urns");
  const [prodMat, setProdMat] = useState<ProductMaterial>("Marble");
  const [prodPrice, setProdPrice] = useState("6500");
  const [prodQty, setProdQty] = useState("4");
  const [prodBin, setProdBin] = useState("MENZI-B3");

  // Supplier & CSV import
  const [supCode, setSupCode] = useState("");
  const [supName, setSupName] = useState("");
  const [supContact, setSupContact] = useState("");
  const [supEmail, setSupEmail] = useState("");
  const [supPhone, setSupPhone] = useState("");
  const [supAddr, setSupAddr] = useState("Mati City, Davao Oriental");
  const [supMode, setSupMode] = useState<SupplierIntegrationMode>("Structured CSV Import");

  const [csvSupplierId, setCsvSupplierId] = useState("");
  const [csvExpectedDate, setCsvExpectedDate] = useState("2027-01-10");
  const [csvText, setCsvText] = useState(DEFAULT_CSV);

  // Create PO & TC-10 Partial Delivery
  const [poSupplierId, setPoSupplierId] = useState("");
  const [poExpectedDate, setPoExpectedDate] = useState("2027-01-08");
  const [poProductId, setPoProductId] = useState("");
  const [poQty, setPoQty] = useState("4");
  const [poUnitCost, setPoUnitCost] = useState("18000");

  const [delPoId, setDelPoId] = useState("");
  const [delPoItemId, setDelPoItemId] = useState("");
  const [delQty, setDelQty] = useState("1");
  const [delRef, setDelRef] = useState("DR-2026-880");
  const [delNotes, setDelNotes] = useState("Partial shipment received OK");

  const loadAll = useCallback(async () => {
    try {
      const [pRes, aRes, sRes, poRes, dRes] = await Promise.all([
        fetch("/api/products", { cache: "no-store" }),
        fetch("/api/inventory/adjustments", { cache: "no-store" }),
        fetch("/api/suppliers", { cache: "no-store" }),
        fetch("/api/purchase-orders", { cache: "no-store" }),
        fetch("/api/deliveries", { cache: "no-store" }),
      ]);
      if (pRes.ok) {
        const d = (await pRes.json()) as { products: MemorialProductRecord[] };
        setProducts(d.products || []);
        if (d.products?.length) {
          const first = String(d.products[0].productId);
          setAdjProductId((p) => p || first);
          setPoProductId((p) => p || first);
        }
      }
      if (aRes.ok) {
        const d = (await aRes.json()) as { adjustments: StockAdjustmentRecord[] };
        setAdjustments(d.adjustments || []);
      }
      if (sRes.ok) {
        const d = (await sRes.json()) as { suppliers: SupplierRecord[] };
        setSuppliers(d.suppliers || []);
        if (d.suppliers?.length) {
          const first = String(d.suppliers[0].supplierId);
          setCsvSupplierId((p) => p || first);
          setPoSupplierId((p) => p || first);
        }
      }
      if (poRes.ok) {
        const d = (await poRes.json()) as { purchaseOrders: PurchaseOrderRecord[] };
        const list = d.purchaseOrders || [];
        setOrders(list);
        const approved = list.find((o) => o.approvalStatus === "APPROVED" && o.deliveryStatus !== "DELIVERED");
        if (approved) {
          setDelPoId((p) => p || String(approved.poId));
          if (approved.items[0]) {
            setDelPoItemId((p) => p || String(approved.items[0].poItemId));
          }
        }
      }
      if (dRes.ok) {
        const d = (await dRes.json()) as { deliveries: SupplierDeliveryRecord[] };
        setDeliveries(d.deliveries || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useDatabaseSync(loadAll);

  async function handleAdjustStock(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    const res = await fetch("/api/inventory/adjustments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: Number(adjProductId),
        movementType: adjMovement,
        adjustmentQty: Number(adjQty),
        reasonCode: adjReason,
        notes: adjNotes || null,
      }),
    });
    const d = (await res.json()) as {
      ok: boolean;
      error?: string;
      product?: MemorialProductRecord;
    };
    if (!res.ok || !d.ok) {
      setBanner({ tone: "err", text: d.error || "Stock adjustment rejected." });
      return;
    }
    setAdjNotes("");
    setBanner({
      tone: "ok",
      text: `Adjusted ${d.product?.sku} (${adjReason}). On-hand: ${d.product?.qtyOnHand}, Available: ${d.product?.qtyAvailable}.`,
    });
    emitDatabaseSync("inventory");
    await loadAll();
  }

  async function handleCreateProduct(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sku: prodSku,
        productName: prodName,
        category: prodCat,
        material: prodMat,
        unitPrice: Number(prodPrice),
        initialQty: Number(prodQty),
        warehouseBin: prodBin,
        imagePath: "/images/catalog/marble-urn.jpg",
      }),
    });
    const d = (await res.json()) as { ok: boolean; error?: string; product?: MemorialProductRecord };
    if (!res.ok || !d.ok) {
      setBanner({ tone: "err", text: d.error || "Failed to add product." });
      return;
    }
    setProdSku("");
    setProdName("");
    setBanner({ tone: "ok", text: `Added catalog SKU ${d.product?.sku} to MySQL.` });
    emitDatabaseSync("inventory");
    await loadAll();
  }

  async function handleCreateSupplier(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    const res = await fetch("/api/suppliers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        supplierCode: supCode,
        supplierName: supName,
        contactPerson: supContact,
        email: supEmail,
        phone: supPhone,
        address: supAddr,
        integrationMode: supMode,
      }),
    });
    const d = (await res.json()) as { ok: boolean; error?: string; supplier?: SupplierRecord };
    if (!res.ok || !d.ok) {
      setBanner({ tone: "err", text: d.error || "Supplier creation failed." });
      return;
    }
    setSupCode("");
    setSupName("");
    setSupContact("");
    setSupEmail("");
    setSupPhone("");
    setBanner({ tone: "ok", text: `Registered supplier ${d.supplier?.supplierName}.` });
    await loadAll();
  }

  async function handleCsvImport(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    const res = await fetch("/api/suppliers/import-csv", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        supplierId: Number(csvSupplierId),
        expectedDelivery: csvExpectedDate,
        csvText,
      }),
    });
    const d = (await res.json()) as {
      ok: boolean;
      error?: string;
      purchaseOrder?: PurchaseOrderRecord;
      importedRows?: number;
    };
    if (!res.ok || !d.ok) {
      setBanner({ tone: "err", text: d.error || "CSV import failed." });
      return;
    }
    setBanner({
      tone: "ok",
      text: `Imported ${d.importedRows} CSV line(s) into Purchase Order ${d.purchaseOrder?.poNumber}.`,
    });
    await loadAll();
  }

  async function handleCreatePo(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    const prod = products.find((p) => String(p.productId) === poProductId);
    if (!prod) return;
    const res = await fetch("/api/purchase-orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        supplierId: Number(poSupplierId),
        expectedDelivery: poExpectedDate,
        items: [
          {
            productId: prod.productId,
            sku: prod.sku,
            itemDescription: prod.productName,
            orderedQty: Number(poQty),
            unitCost: Number(poUnitCost),
          },
        ],
      }),
    });
    const d = (await res.json()) as { ok: boolean; error?: string; purchaseOrder?: PurchaseOrderRecord };
    if (!res.ok || !d.ok) {
      setBanner({ tone: "err", text: d.error || "PO creation failed." });
      return;
    }
    setBanner({ tone: "ok", text: `Created Purchase Order ${d.purchaseOrder?.poNumber}.` });
    await loadAll();
  }

  async function handleApprovePo(poId: number, approvalStatus: "APPROVED" | "ON_HOLD") {
    setBanner(null);
    const res = await fetch(`/api/purchase-orders/${poId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approvalStatus }),
    });
    const d = (await res.json()) as { ok: boolean; error?: string; purchaseOrder?: PurchaseOrderRecord };
    if (!res.ok || !d.ok) {
      setBanner({ tone: "err", text: d.error || "PO update failed." });
      return;
    }
    setBanner({
      tone: "ok",
      text: `Purchase Order ${d.purchaseOrder?.poNumber} updated to ${approvalStatus}.`,
    });
    await loadAll();
  }

  async function handleRecordDelivery(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    const res = await fetch("/api/deliveries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        poId: Number(delPoId),
        poItemId: Number(delPoItemId),
        receivedQty: Number(delQty),
        deliveryReference: delRef,
        notes: delNotes,
      }),
    });
    const d = (await res.json()) as {
      ok: boolean;
      error?: string;
      purchaseOrder?: PurchaseOrderRecord;
    };
    if (!res.ok || !d.ok) {
      setBanner({ tone: "err", text: d.error || "Delivery recording failed." });
      return;
    }
    setBanner({
      tone: "ok",
      text: `Delivery recorded on ${d.purchaseOrder?.poNumber} → Status: ${d.purchaseOrder?.deliveryStatus}. Warehouse stock synchronized.`,
    });
    emitDatabaseSync("inventory");
    await loadAll();
  }

  const selectedDeliveryPo = orders.find((o) => String(o.poId) === delPoId);
  const totalValuation = products.reduce((s, p) => s + p.qtyOnHand * p.unitPrice, 0);
  const lowStockCount = products.filter((p) => p.qtyAvailable <= p.reorderThreshold).length;

  return (
    <div className="flex flex-col gap-6">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">STOCK VALUATION</p>
          <p className="mt-2 font-serif text-[28px] font-semibold tabular-nums text-[#062f58]">
            {fmtPhp(totalValuation)}
          </p>
          <p className="mt-1 font-sans text-[12px] text-[#475569]">{products.length} catalog SKUs</p>
        </div>
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">LOW-STOCK ALERTS</p>
          <p className="mt-2 font-serif text-[28px] font-semibold text-[#0a5b91]">{lowStockCount}</p>
          <p className="mt-1 font-sans text-[12px] text-[#475569]">At or below reorder threshold</p>
        </div>
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">ACTIVE SUPPLIERS</p>
          <p className="mt-2 font-serif text-[28px] font-semibold text-[#062f58]">{suppliers.length}</p>
          <p className="mt-1 font-sans text-[12px] text-[#309a62]">Portal · CSV · Secure Email</p>
        </div>
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">PURCHASE ORDERS</p>
          <p className="mt-2 font-serif text-[28px] font-semibold text-[#062f58]">{orders.length}</p>
          <p className="mt-1 font-sans text-[12px] text-[#475569]">
            {orders.filter((o) => o.deliveryStatus === "PARTIAL").length} partial deliveries
          </p>
        </div>
      </section>

      {banner && (
        <div
          role="status"
          className={`no-print flex items-center justify-between rounded-[12px] border px-4 py-3 font-sans text-[13.5px] font-medium ${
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

      <div className="no-print flex flex-wrap gap-2 rounded-[14px] border border-[#a0dbf3]/80 bg-white p-2">
        {(
          [
            { id: "stock", label: "Stock & TC-09 Adjustments" },
            { id: "suppliers", label: "Suppliers & CSV Import" },
            { id: "orders", label: "POs & TC-10 Partial Deliveries" },
            { id: "reports", label: "Inventory Report" },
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

      {/* TAB 1: STOCK & TC-09 REASON-CODED ADJUSTMENTS */}
      {!loading && activeTab === "stock" && (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.45fr_1fr]">
            <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
              <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
                Memorial Warehouse Stock (Synced to Family Catalog)
              </h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left font-sans text-[13px]">
                  <thead>
                    <tr className="border-b border-[#a0dbf3] bg-[#a0dbf3]/15 text-[11px] font-semibold text-[#062f58]">
                      <th className="p-2.5">SKU / ITEM</th>
                      <th className="p-2.5">BIN</th>
                      <th className="p-2.5">ON HAND</th>
                      <th className="p-2.5">RESERVED</th>
                      <th className="p-2.5">AVAILABLE</th>
                      <th className="p-2.5">PRICE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#a0dbf3]/40">
                    {products.map((p) => (
                      <tr key={p.productId}>
                        <td className="p-2.5">
                          <span className="font-mono font-bold text-[#062f58]">{p.sku}</span>
                          <div className="text-[12px] text-[#475569]">{p.productName}</div>
                        </td>
                        <td className="p-2.5 font-mono text-[12px]">{p.warehouseBin}</td>
                        <td className="p-2.5 font-semibold">{p.qtyOnHand}</td>
                        <td className="p-2.5 text-[#0a5b91]">{p.qtyReserved}</td>
                        <td className="p-2.5">
                          <span
                            className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ${
                              p.qtyAvailable <= p.reorderThreshold
                                ? "border border-[#0a5b91]/40 bg-[#a0dbf3]/35 text-[#062f58]"
                                : "bg-[#309a62]/15 text-[#309a62]"
                            }`}
                          >
                            {p.qtyAvailable} avail
                          </span>
                        </td>
                        <td className="p-2.5 tabular-nums">{fmtPhp(p.unitPrice)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* TC-09 Reason-Coded Adjustment + Add SKU */}
            <div className="flex flex-col gap-5">
              <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
                <h2 className="font-serif text-[19px] font-semibold text-[#062f58]">
                  TC-09: Reason-Coded Stock Adjustment
                </h2>
                <form onSubmit={handleAdjustStock} className="mt-3 flex flex-col gap-2.5 font-sans text-[13px]">
                  <select
                    value={adjProductId}
                    onChange={(e) => setAdjProductId(e.target.value)}
                    className="h-[38px] rounded-[8px] border border-[#94a3b8] bg-white px-3"
                  >
                    {products.map((p) => (
                      <option key={p.productId} value={p.productId}>
                        {p.sku} — {p.productName} (On Hand: {p.qtyOnHand})
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={adjMovement}
                      onChange={(e) => setAdjMovement(e.target.value as typeof adjMovement)}
                      className="h-[38px] rounded-[8px] border border-[#94a3b8] bg-white px-2.5"
                    >
                      <option value="MANUAL_ADJUSTMENT">Manual Adjustment (+/-)</option>
                      <option value="STOCK_IN">Stock-In (+)</option>
                      <option value="STOCK_OUT">Stock-Out (-)</option>
                    </select>
                    <input
                      type="number"
                      required
                      value={adjQty}
                      onChange={(e) => setAdjQty(e.target.value)}
                      placeholder="Qty (e.g. -1 or +2)"
                      className="h-[38px] rounded-[8px] border border-[#94a3b8] px-3 font-mono"
                    />
                  </div>
                  <select
                    required
                    value={adjReason}
                    onChange={(e) => setAdjReason(e.target.value as StockReasonCode)}
                    className="h-[38px] rounded-[8px] border border-[#94a3b8] bg-white px-3 font-semibold text-[#062f58]"
                  >
                    {MANUAL_REASONS.map((r) => (
                      <option key={r} value={r}>
                        Reason: {r}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={adjNotes}
                    onChange={(e) => setAdjNotes(e.target.value)}
                    placeholder="Inspection notes (e.g., Cracked corner during transport)"
                    className="h-[38px] rounded-[8px] border border-[#94a3b8] px-3"
                  />
                  <button
                    type="submit"
                    className="h-[40px] cursor-pointer rounded-[9px] bg-[#062f58] font-semibold text-white hover:bg-[#0a5b91]"
                  >
                    Apply Stock Adjustment
                  </button>
                </form>
              </section>

              <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
                <h2 className="font-serif text-[18px] font-semibold text-[#062f58]">
                  Add Memorial Product SKU
                </h2>
                <form onSubmit={handleCreateProduct} className="mt-3 grid grid-cols-2 gap-2 font-sans text-[12.5px]">
                  <input required placeholder="SKU (e.g. URN-BRZ-05)" value={prodSku} onChange={(e) => setProdSku(e.target.value)} className="h-[36px] rounded-[8px] border border-[#94a3b8] px-2.5 font-mono" />
                  <input required placeholder="Product Name" value={prodName} onChange={(e) => setProdName(e.target.value)} className="h-[36px] rounded-[8px] border border-[#94a3b8] px-2.5" />
                  <select value={prodCat} onChange={(e) => setProdCat(e.target.value as ProductCategory)} className="h-[36px] rounded-[8px] border border-[#94a3b8] bg-white px-2">
                    <option value="Caskets">Caskets</option>
                    <option value="Urns">Urns</option>
                    <option value="Gravestones & Plaques">Gravestones &amp; Plaques</option>
                  </select>
                  <select value={prodMat} onChange={(e) => setProdMat(e.target.value as ProductMaterial)} className="h-[36px] rounded-[8px] border border-[#94a3b8] bg-white px-2">
                    <option value="Hardwood">Hardwood</option>
                    <option value="Metal">Metal</option>
                    <option value="Marble">Marble</option>
                    <option value="Granite">Granite</option>
                  </select>
                  <input type="number" required placeholder="Unit Price" value={prodPrice} onChange={(e) => setProdPrice(e.target.value)} className="h-[36px] rounded-[8px] border border-[#94a3b8] px-2.5" />
                  <div className="grid grid-cols-2 gap-1.5">
                    <input type="number" required placeholder="Qty" value={prodQty} onChange={(e) => setProdQty(e.target.value)} className="h-[36px] rounded-[8px] border border-[#94a3b8] px-2" />
                    <input required placeholder="Bin" value={prodBin} onChange={(e) => setProdBin(e.target.value)} className="h-[36px] rounded-[8px] border border-[#94a3b8] px-2 font-mono" />
                  </div>
                  <button type="submit" className="col-span-2 h-[38px] cursor-pointer rounded-[8px] bg-[#0a5b91] font-semibold text-white hover:bg-[#062f58]">
                    Add Product to Catalog
                  </button>
                </form>
              </section>
            </div>
          </div>

          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
            <h2 className="font-serif text-[19px] font-semibold text-[#062f58]">
              Inventory Movement &amp; Adjustment Audit History
            </h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left font-sans text-[12.5px]">
                <thead>
                  <tr className="border-b border-[#a0dbf3] bg-[#a0dbf3]/15 text-[11px] font-semibold text-[#062f58]">
                    <th className="p-2">TIMESTAMP</th>
                    <th className="p-2">SKU</th>
                    <th className="p-2">PREV → NEW</th>
                    <th className="p-2">REASON</th>
                    <th className="p-2">BY / NOTES</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#a0dbf3]/35">
                  {adjustments.slice(0, 15).map((a) => (
                    <tr key={a.adjustmentId}>
                      <td className="p-2 font-mono text-[11.5px] text-[#475569]">{a.createdAt}</td>
                      <td className="p-2 font-mono font-semibold text-[#062f58]">{a.sku}</td>
                      <td className="p-2 font-mono">
                        {a.previousQty} → <strong>{a.newQty}</strong> ({a.adjustmentQty > 0 ? `+${a.adjustmentQty}` : a.adjustmentQty})
                      </td>
                      <td className="p-2 font-semibold text-[#0a5b91]">{a.reasonCode}</td>
                      <td className="p-2 text-[#475569]">
                        {a.adjustedByName} {a.notes ? `· ${a.notes}` : ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: SUPPLIERS & CSV IMPORT */}
      {!loading && activeTab === "suppliers" && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.2fr_1fr]">
          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
            <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
              Supplier Directory ({suppliers.length})
            </h2>
            <div className="mt-3 flex flex-col gap-2.5">
              {suppliers.map((s) => (
                <div key={s.supplierId} className="rounded-[12px] border border-[#a0dbf3]/80 bg-[#a0dbf3]/10 p-3.5 font-sans text-[13px]">
                  <div className="flex justify-between">
                    <span className="font-semibold text-[#062f58]">
                      {s.supplierName} ({s.supplierCode})
                    </span>
                    <span className="rounded-full bg-[#062f58] px-2.5 py-0.5 font-mono text-[10.5px] text-white">
                      {s.integrationMode}
                    </span>
                  </div>
                  <p className="mt-1 text-[12px] text-[#475569]">
                    {s.contactPerson} · {s.email} · {s.phone} · {s.address}
                  </p>
                </div>
              ))}
            </div>

            <form onSubmit={handleCreateSupplier} className="mt-5 grid grid-cols-2 gap-2.5 border-t border-[#a0dbf3]/60 pt-4 font-sans text-[12.5px]">
              <p className="col-span-2 font-semibold text-[#062f58]">Register New Supplier</p>
              <input required placeholder="Code (SUP-DAV-04)" value={supCode} onChange={(e) => setSupCode(e.target.value)} className="h-[36px] rounded-[8px] border border-[#94a3b8] px-2.5 font-mono" />
              <input required placeholder="Company Name" value={supName} onChange={(e) => setSupName(e.target.value)} className="h-[36px] rounded-[8px] border border-[#94a3b8] px-2.5" />
              <input required placeholder="Contact Person" value={supContact} onChange={(e) => setSupContact(e.target.value)} className="h-[36px] rounded-[8px] border border-[#94a3b8] px-2.5" />
              <input required type="email" placeholder="Email" value={supEmail} onChange={(e) => setSupEmail(e.target.value)} className="h-[36px] rounded-[8px] border border-[#94a3b8] px-2.5" />
              <input required placeholder="Phone" value={supPhone} onChange={(e) => setSupPhone(e.target.value)} className="h-[36px] rounded-[8px] border border-[#94a3b8] px-2.5" />
              <select value={supMode} onChange={(e) => setSupMode(e.target.value as SupplierIntegrationMode)} className="h-[36px] rounded-[8px] border border-[#94a3b8] bg-white px-2">
                <option value="Supplier Web Portal">Supplier Web Portal</option>
                <option value="Structured CSV Import">Structured CSV Import</option>
                <option value="Secure Email PO">Secure Email PO</option>
              </select>
              <input required placeholder="Address" value={supAddr} onChange={(e) => setSupAddr(e.target.value)} className="col-span-2 h-[36px] rounded-[8px] border border-[#94a3b8] px-2.5" />
              <button type="submit" className="col-span-2 h-[38px] cursor-pointer rounded-[8px] bg-[#062f58] font-semibold text-white">
                Add Supplier
              </button>
            </form>
          </section>

          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
            <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
              Structured CSV Supplier PO Import
            </h2>
            <p className="mt-1 font-sans text-[12.5px] text-[#475569]">
              Non-API supplier integration channel: import CSV line items (`sku,item_description,ordered_qty,unit_cost`) into MySQL purchase orders.
            </p>
            <form onSubmit={handleCsvImport} className="mt-4 flex flex-col gap-3 font-sans text-[13px]">
              <select value={csvSupplierId} onChange={(e) => setCsvSupplierId(e.target.value)} className="h-[38px] rounded-[8px] border border-[#94a3b8] bg-white px-3">
                {suppliers.map((s) => (
                  <option key={s.supplierId} value={s.supplierId}>{s.supplierName}</option>
                ))}
              </select>
              <input type="date" required value={csvExpectedDate} onChange={(e) => setCsvExpectedDate(e.target.value)} className="h-[38px] rounded-[8px] border border-[#94a3b8] px-3" />
              <textarea
                rows={5}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="rounded-[10px] border border-[#94a3b8] p-3 font-mono text-[12px]"
              />
              <button type="submit" className="h-[40px] cursor-pointer rounded-[9px] bg-[#0a5b91] font-semibold text-white hover:bg-[#062f58]">
                Import CSV as Purchase Order
              </button>
            </form>
          </section>
        </div>
      )}

      {/* TAB 3: PURCHASE ORDERS & TC-10 PARTIAL DELIVERIES */}
      {!loading && activeTab === "orders" && (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr]">
            <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
              <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
                Purchase Orders &amp; Delivery Fulfillment
              </h2>
              <div className="mt-3 flex flex-col gap-3">
                {orders.map((po) => (
                  <div key={po.poId} className="rounded-[12px] border border-[#a0dbf3]/80 bg-[#a0dbf3]/8 p-4 font-sans text-[13px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-bold text-[#062f58]">
                        {po.poNumber} · {po.supplierName}
                      </span>
                      <div className="flex gap-1.5 font-mono text-[10.5px]">
                        <span className="rounded-full bg-[#062f58] px-2.5 py-0.5 text-white">{po.approvalStatus}</span>
                        <span className="rounded-full bg-[#309a62]/15 px-2.5 py-0.5 font-bold text-[#309a62]">{po.deliveryStatus}</span>
                      </div>
                    </div>
                    <p className="mt-1 text-[12px] text-[#475569]">
                      Total: <strong>{fmtPhp(po.totalCost)}</strong> · ETA: {po.expectedDelivery}
                    </p>
                    <ul className="mt-2 flex flex-col gap-1 font-mono text-[11.5px] text-[#062f58]">
                      {po.items.map((it) => (
                        <li key={it.poItemId}>
                          • {it.sku} — {it.itemDescription}: <strong>{it.receivedQty} / {it.orderedQty}</strong> received
                        </li>
                      ))}
                    </ul>
                    {po.approvalStatus !== "APPROVED" && (
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleApprovePo(po.poId, "APPROVED")}
                          className="cursor-pointer rounded-[8px] bg-[#309a62] px-3 py-1 text-[12px] font-semibold text-white"
                        >
                          Approve PO
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApprovePo(po.poId, "ON_HOLD")}
                          className="cursor-pointer rounded-[8px] border border-[#062f58]/30 px-3 py-1 text-[12px] font-semibold text-[#062f58]"
                        >
                          Hold
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <div className="flex flex-col gap-5">
              <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
                <h2 className="font-serif text-[19px] font-semibold text-[#062f58]">
                  TC-10: Record Partial / Full Supplier Delivery
                </h2>
                <form onSubmit={handleRecordDelivery} className="mt-3 flex flex-col gap-2.5 font-sans text-[13px]">
                  <select
                    value={delPoId}
                    onChange={(e) => {
                      setDelPoId(e.target.value);
                      const po = orders.find((o) => String(o.poId) === e.target.value);
                      setDelPoItemId(po?.items[0] ? String(po.items[0].poItemId) : "");
                    }}
                    className="h-[38px] rounded-[8px] border border-[#94a3b8] bg-white px-3"
                  >
                    {orders
                      .filter((o) => o.approvalStatus === "APPROVED" && o.deliveryStatus !== "DELIVERED")
                      .map((o) => (
                        <option key={o.poId} value={o.poId}>
                          {o.poNumber} ({o.deliveryStatus}) — {o.supplierName}
                        </option>
                      ))}
                  </select>
                  <select
                    value={delPoItemId}
                    onChange={(e) => setDelPoItemId(e.target.value)}
                    className="h-[38px] rounded-[8px] border border-[#94a3b8] bg-white px-3"
                  >
                    {(selectedDeliveryPo?.items || []).map((it) => (
                      <option key={it.poItemId} value={it.poItemId}>
                        {it.sku} ({it.receivedQty}/{it.orderedQty} received)
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" min="1" required value={delQty} onChange={(e) => setDelQty(e.target.value)} placeholder="Received Qty" className="h-[38px] rounded-[8px] border border-[#94a3b8] px-3 font-mono" />
                    <input required value={delRef} onChange={(e) => setDelRef(e.target.value)} placeholder="DR Ref" className="h-[38px] rounded-[8px] border border-[#94a3b8] px-3 font-mono" />
                  </div>
                  <input value={delNotes} onChange={(e) => setDelNotes(e.target.value)} placeholder="Notes" className="h-[38px] rounded-[8px] border border-[#94a3b8] px-3" />
                  <button type="submit" className="h-[40px] cursor-pointer rounded-[9px] bg-[#309a62] font-semibold text-white hover:bg-[#062f58]">
                    Post Delivery &amp; Update Stock
                  </button>
                </form>
              </section>

              <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
                <h2 className="font-serif text-[18px] font-semibold text-[#062f58]">
                  Create Restock Purchase Order
                </h2>
                <form onSubmit={handleCreatePo} className="mt-3 flex flex-col gap-2.5 font-sans text-[12.5px]">
                  <select value={poSupplierId} onChange={(e) => setPoSupplierId(e.target.value)} className="h-[36px] rounded-[8px] border border-[#94a3b8] bg-white px-2.5">
                    {suppliers.map((s) => (
                      <option key={s.supplierId} value={s.supplierId}>{s.supplierName}</option>
                    ))}
                  </select>
                  <select value={poProductId} onChange={(e) => setPoProductId(e.target.value)} className="h-[36px] rounded-[8px] border border-[#94a3b8] bg-white px-2.5">
                    {products.map((p) => (
                      <option key={p.productId} value={p.productId}>{p.sku} — {p.productName}</option>
                    ))}
                  </select>
                  <div className="grid grid-cols-3 gap-2">
                    <input type="number" min="1" required value={poQty} onChange={(e) => setPoQty(e.target.value)} placeholder="Qty" className="h-[36px] rounded-[8px] border border-[#94a3b8] px-2" />
                    <input type="number" min="1" required value={poUnitCost} onChange={(e) => setPoUnitCost(e.target.value)} placeholder="Unit Cost" className="h-[36px] rounded-[8px] border border-[#94a3b8] px-2" />
                    <input type="date" required value={poExpectedDate} onChange={(e) => setPoExpectedDate(e.target.value)} className="h-[36px] rounded-[8px] border border-[#94a3b8] px-2" />
                  </div>
                  <button type="submit" className="h-[38px] cursor-pointer rounded-[8px] bg-[#062f58] font-semibold text-white">
                    Create Purchase Order
                  </button>
                </form>
              </section>
            </div>
          </div>

          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
            <h2 className="font-serif text-[18px] font-semibold text-[#062f58]">
              Supplier Delivery Receipts ({deliveries.length})
            </h2>
            <div className="mt-2 flex flex-col gap-2 font-sans text-[12.5px]">
              {deliveries.map((d) => (
                <div key={d.deliveryId} className="flex flex-wrap justify-between rounded-[10px] border border-[#a0dbf3]/60 px-3 py-2">
                  <span>
                    <strong className="font-mono text-[#062f58]">{d.deliveryReference}</strong> · {d.poNumber} · {d.sku} (+{d.receivedQty} units)
                  </span>
                  <span className="text-[#475569]">
                    {d.receivedByName} · {d.deliveredAt}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: INVENTORY REPORT */}
      {!loading && activeTab === "reports" && (
        <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-[22px] font-semibold text-[#062f58]">
                Memorial Inventory Valuation Report
              </h2>
              <p className="font-sans text-[13px] text-[#475569]">
                Total stock valuation: <strong>{fmtPhp(totalValuation)}</strong> across {products.length} SKUs.
              </p>
            </div>
            <div className="no-print flex gap-2">
              <button
                type="button"
                onClick={() => window.open("/api/reports/inventory?format=csv", "_self")}
                className="inline-flex h-[38px] cursor-pointer items-center rounded-[9px] bg-[#062f58] px-4 font-sans text-[13px] font-semibold text-white hover:bg-[#0a5b91]"
              >
                Export Inventory CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-[38px] cursor-pointer items-center rounded-[9px] border border-[#a0dbf3] px-4 font-sans text-[13px] font-semibold text-[#062f58]"
              >
                Print Report
              </button>
            </div>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left font-sans text-[13px]">
              <thead>
                <tr className="border-b border-[#a0dbf3] bg-[#a0dbf3]/15 text-[11px] font-semibold text-[#062f58]">
                  <th className="p-2.5">SKU</th>
                  <th className="p-2.5">PRODUCT</th>
                  <th className="p-2.5">ON HAND</th>
                  <th className="p-2.5">RESERVED</th>
                  <th className="p-2.5">AVAILABLE</th>
                  <th className="p-2.5">VALUATION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#a0dbf3]/40">
                {products.map((p) => (
                  <tr key={p.productId}>
                    <td className="p-2.5 font-mono font-semibold text-[#062f58]">{p.sku}</td>
                    <td className="p-2.5">{p.productName}</td>
                    <td className="p-2.5">{p.qtyOnHand}</td>
                    <td className="p-2.5">{p.qtyReserved}</td>
                    <td className="p-2.5 font-semibold">{p.qtyAvailable}</td>
                    <td className="p-2.5 font-semibold tabular-nums">{fmtPhp(p.qtyOnHand * p.unitPrice)}</td>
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
