"use client";

import Image from "next/image";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { emitDatabaseSync, useDatabaseSync } from "@/lib/utils/client-sync";
import type {
  FuneralCaseRecord,
  MemorialProductRecord,
  PreNeedContractRecord,
  ProductCategory,
  ProductMaterial,
} from "@/types/domain";

const ALL_CATEGORIES: readonly ProductCategory[] = [
  "Caskets",
  "Urns",
  "Gravestones & Plaques",
];

const ALL_MATERIALS: readonly ProductMaterial[] = [
  "Hardwood",
  "Metal",
  "Marble",
  "Granite",
];

function formatStockLabel(qtyAvailable: number): string {
  if (qtyAvailable <= 0) return "Reserved / Out of Stock";
  if (qtyAvailable === 1) return "Last 1 Unit Available";
  return `${qtyAvailable} Units Available`;
}

export function MemorialCatalogClient() {
  const [products, setProducts] = useState<MemorialProductRecord[]>([]);
  const [cases, setCases] = useState<FuneralCaseRecord[]>([]);
  const [contracts, setContracts] = useState<PreNeedContractRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<
    ProductCategory[]
  >([]);
  const [selectedMaterials, setSelectedMaterials] = useState<ProductMaterial[]>(
    []
  );
  const [minPrice, setMinPrice] = useState("3000");
  const [maxPrice, setMaxPrice] = useState("150000");
  const [inStockOnly, setInStockOnly] = useState(false);

  const [activeProduct, setActiveProduct] =
    useState<MemorialProductRecord | null>(null);
  const [inscriptionNotes, setInscriptionNotes] = useState("");
  const [selectedLinkValue, setSelectedLinkValue] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [holdConfirmation, setHoldConfirmation] = useState<string | null>(null);
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [conflictAlternatives, setConflictAlternatives] = useState<
    MemorialProductRecord[]
  >([]);

  const loadCatalog = useCallback(async () => {
    try {
      const [prodRes, casesRes, pnRes] = await Promise.all([
        fetch("/api/products", { cache: "no-store" }),
        fetch("/api/funeral-cases", { cache: "no-store" }),
        fetch("/api/pre-need", { cache: "no-store" }),
      ]);
      if (prodRes.ok) {
        const pJson = (await prodRes.json()) as {
          products: MemorialProductRecord[];
        };
        setProducts(pJson.products || []);
      }
      if (casesRes.ok) {
        const cJson = (await casesRes.json()) as { cases: FuneralCaseRecord[] };
        setCases(cJson.cases || []);
        if (cJson.cases?.length) {
          setSelectedLinkValue((prev) => prev || `case:${cJson.cases[0].caseId}`);
        }
      }
      if (pnRes.ok) {
        const pnJson = (await pnRes.json()) as {
          contracts: PreNeedContractRecord[];
        };
        setContracts(pnJson.contracts || []);
        if (pnJson.contracts?.length) {
          setSelectedLinkValue(
            (prev) => prev || `contract:${pnJson.contracts[0].contractId}`
          );
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  useDatabaseSync(loadCatalog);

  function toggleCategory(cat: ProductCategory) {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  }

  function toggleMaterial(mat: ProductMaterial) {
    setSelectedMaterials((prev) =>
      prev.includes(mat) ? prev.filter((m) => m !== mat) : [...prev, mat]
    );
  }

  function resetFilters() {
    setSearch("");
    setSelectedCategories([]);
    setSelectedMaterials([]);
    setMinPrice("3000");
    setMaxPrice("150000");
    setInStockOnly(false);
  }

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const min = Number(minPrice.replace(/[^0-9.]/g, "")) || 0;
    const max = Number(maxPrice.replace(/[^0-9.]/g, "")) || Infinity;

    return products.filter((item) => {
      if (inStockOnly && item.qtyAvailable <= 0) return false;
      if (
        selectedCategories.length > 0 &&
        !selectedCategories.includes(item.category)
      ) {
        return false;
      }
      if (
        selectedMaterials.length > 0 &&
        !selectedMaterials.includes(item.material)
      ) {
        return false;
      }
      if (item.unitPrice < min || item.unitPrice > max) return false;
      if (q) {
        const haystack =
          `${item.productName} ${item.sku} ${item.materialDetail} ${item.category} ${item.description}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    products,
    search,
    selectedCategories,
    selectedMaterials,
    minPrice,
    maxPrice,
    inStockOnly,
  ]);

  function openDrawer(product: MemorialProductRecord) {
    setActiveProduct(product);
    setInscriptionNotes("");
    setHoldConfirmation(null);
    setConflictError(null);
    setConflictAlternatives([]);
  }

  async function handleRequestHold(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeProduct) return;

    setSubmitting(true);
    setHoldConfirmation(null);
    setConflictError(null);
    setConflictAlternatives([]);

    let caseId: number | null = null;
    let contractId: number | null = null;
    if (selectedLinkValue.startsWith("case:")) {
      caseId = Number(selectedLinkValue.replace("case:", ""));
    } else if (selectedLinkValue.startsWith("contract:")) {
      contractId = Number(selectedLinkValue.replace("contract:", ""));
    }

    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: activeProduct.productId,
          quantity: 1,
          caseId,
          contractId,
          inscriptionNotes,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        code?: string;
        error?: string;
        reservation?: { reservationCode: string };
        alternatives?: MemorialProductRecord[];
      };

      if (res.status === 409 && data.code === "ERR_LAST_UNIT_CONFLICT") {
        setConflictError(
          data.error ||
            "This final unit was just reserved. Select an available alternative SKU below."
        );
        setConflictAlternatives(data.alternatives || []);
        await loadCatalog();
        return;
      }

      if (!res.ok || !data.ok) {
        setConflictError(data.error || "Unable to complete reservation hold.");
        return;
      }

      setHoldConfirmation(
        `Reservation ${data.reservation?.reservationCode} locked in MySQL for ${activeProduct.productName} (${activeProduct.sku}). Inventory updated across Family Portal and ACT-04 Warehouse!`
      );
      emitDatabaseSync("inventory");
      await loadCatalog();

      // Refresh active drawer item stock
      setActiveProduct((prev) =>
        prev
          ? {
              ...prev,
              qtyAvailable: Math.max(0, prev.qtyAvailable - 1),
              qtyReserved: prev.qtyReserved + 1,
            }
          : null
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-[32px] md:px-10">
      {/* Page Header + Search */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="font-serif text-[32px] font-semibold leading-[1.15] text-[#062f58]">
            Memorial Catalog
          </h1>
          <p className="mt-1 font-sans text-[14.5px] text-[#475569]">
            Live Mati City Menzi warehouse stock with atomic MySQL reservation
            holds and last-unit protection.
          </p>
        </div>

        <div className="relative w-full md:w-[460px]">
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#0a5b91]"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search mahogany caskets, marble urns, granite markers..."
            aria-label="Search memorial catalog"
            className="h-[42px] w-full rounded-[12px] border border-[#a0dbf3] bg-white pl-10 pr-4 font-sans text-[14px] text-[#0f172a] placeholder:text-[#64748b] shadow-[0_4px_14px_rgba(6,47,88,0.04)] focus:border-[#0a5b91] focus:outline-none focus:ring-2 focus:ring-[#74d0ea]/45"
          />
        </div>
      </div>

      {/* Main Split: Left Filters + Right Product Grid */}
      <div className="mt-[28px] grid grid-cols-1 items-start gap-[24px] lg:grid-cols-[290px_1fr]">
        {/* Filter Sidebar */}
        <aside
          aria-label="Catalog filters"
          className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-[24px] shadow-[0_8px_24px_rgba(6,47,88,0.05)]"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-[14px] font-semibold text-[#062f58]">
              Category
            </h2>
            {(selectedCategories.length > 0 ||
              selectedMaterials.length > 0 ||
              search ||
              inStockOnly) && (
              <button
                type="button"
                onClick={resetFilters}
                className="cursor-pointer font-sans text-[12px] font-medium text-[#0a5b91] hover:underline"
              >
                Reset
              </button>
            )}
          </div>

          <div className="mt-[12px] flex flex-col gap-[10px]">
            {ALL_CATEGORIES.map((cat) => {
              const checked = selectedCategories.includes(cat);
              return (
                <label
                  key={cat}
                  className="flex cursor-pointer items-center gap-[10px] select-none"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCategory(cat)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`inline-flex size-[17px] shrink-0 items-center justify-center rounded-[5px] border text-[11px] font-bold transition-colors ${
                      checked
                        ? "border-[#062f58] bg-[#062f58] text-white"
                        : "border-[#94a3b8] bg-white text-transparent"
                    }`}
                  >
                    ✓
                  </span>
                  <span className="font-sans text-[14px] text-[#0f172a]">
                    {cat}
                  </span>
                </label>
              );
            })}
          </div>

          <div className="my-[20px] h-px w-full bg-[#a0dbf3]/45" />

          <h2 className="font-sans text-[14px] font-semibold text-[#062f58]">
            Material
          </h2>
          <div className="mt-[12px] flex flex-col gap-[10px]">
            {ALL_MATERIALS.map((mat) => {
              const checked = selectedMaterials.includes(mat);
              return (
                <label
                  key={mat}
                  className="flex cursor-pointer items-center gap-[10px] select-none"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleMaterial(mat)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`inline-flex size-[17px] shrink-0 items-center justify-center rounded-[5px] border text-[11px] font-bold transition-colors ${
                      checked
                        ? "border-[#062f58] bg-[#062f58] text-white"
                        : "border-[#94a3b8] bg-white text-transparent"
                    }`}
                  >
                    ✓
                  </span>
                  <span className="font-sans text-[14px] text-[#0f172a]">
                    {mat}
                  </span>
                </label>
              );
            })}
          </div>

          <div className="my-[20px] h-px w-full bg-[#a0dbf3]/45" />

          <h2 className="font-sans text-[14px] font-semibold text-[#062f58]">
            Price range (PHP)
          </h2>
          <div className="mt-[12px] grid grid-cols-2 gap-[10px]">
            <label className="flex flex-col gap-1">
              <span className="sr-only">Minimum price in PHP</span>
              <input
                type="text"
                inputMode="numeric"
                value={`₱${Number(minPrice.replace(/[^0-9]/g, "") || 0).toLocaleString("en-PH")}`}
                onChange={(e) =>
                  setMinPrice(e.target.value.replace(/[^0-9]/g, ""))
                }
                className="h-[36px] w-full rounded-[8px] border border-[#94a3b8]/80 bg-white px-[11px] font-sans text-[13.5px] text-[#062f58] focus:border-[#0a5b91] focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="sr-only">Maximum price in PHP</span>
              <input
                type="text"
                inputMode="numeric"
                value={`₱${Number(maxPrice.replace(/[^0-9]/g, "") || 0).toLocaleString("en-PH")}`}
                onChange={(e) =>
                  setMaxPrice(e.target.value.replace(/[^0-9]/g, ""))
                }
                className="h-[36px] w-full rounded-[8px] border border-[#94a3b8]/80 bg-white px-[11px] font-sans text-[13.5px] text-[#062f58] focus:border-[#0a5b91] focus:outline-none"
              />
            </label>
          </div>

          <div className="my-[20px] h-px w-full bg-[#a0dbf3]/45" />

          <div className="flex items-center justify-between gap-3">
            <span className="font-sans text-[13.5px] font-medium text-[#062f58]">
              Show available stock only
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={inStockOnly}
              onClick={() => setInStockOnly((v) => !v)}
              className={`relative inline-flex h-[22px] w-[40px] shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                inStockOnly ? "bg-[#309a62]" : "bg-[#94a3b8]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`inline-block size-[16px] rounded-full bg-white shadow-xs transition-transform ${
                  inStockOnly ? "translate-x-[20px]" : "translate-x-[4px]"
                }`}
              />
            </button>
          </div>
        </aside>

        {/* Product Grid */}
        <section aria-label="Memorial products">
          {loading ? (
            <div className="grid grid-cols-1 gap-[20px] sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-[340px] animate-pulse rounded-[18px] border border-[#a0dbf3]/60 bg-[#a0dbf3]/15"
                />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[18px] border border-[#a0dbf3]/80 bg-white px-6 py-16 text-center">
              <p className="font-serif text-[20px] font-semibold text-[#062f58]">
                No memorial items match your current filters
              </p>
              <p className="mt-2 font-sans text-[14px] text-[#475569]">
                Try broadening your material, category, or price range.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 h-[40px] cursor-pointer rounded-[10px] bg-[#062f58] px-5 font-sans text-[14px] font-semibold text-white hover:bg-[#0a5b91]"
              >
                Reset all filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-[20px] sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((item) => {
                const isLowOrOut = item.qtyAvailable <= 1;
                return (
                  <article
                    key={item.productId}
                    className="flex flex-col overflow-hidden rounded-[18px] border border-[#a0dbf3]/80 bg-white p-[16px] shadow-[0_8px_24px_rgba(6,47,88,0.05)] transition-all hover:border-[#74d0ea] hover:shadow-[0_14px_34px_rgba(6,47,88,0.1)]"
                  >
                    <div className="relative h-[170px] w-full overflow-hidden rounded-[12px] border border-[#a0dbf3]/45 bg-[#a0dbf3]/10">
                      <Image
                        src={item.imagePath}
                        alt={item.productName}
                        fill
                        loading="eager"
                        sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 340px"
                        className="object-cover"
                      />
                    </div>

                    <div className="mt-[14px] flex flex-1 flex-col justify-between">
                      <div>
                        <h3 className="font-sans text-[16px] font-semibold text-[#062f58]">
                          {item.productName}
                        </h3>
                        <p className="mt-[3px] font-mono text-[11.5px] text-[#475569]">
                          {item.sku} · {item.materialDetail} · {item.dimensions}
                        </p>

                        <div className="mt-[12px] flex flex-wrap items-center justify-between gap-2">
                          <span className="font-serif text-[20px] font-semibold text-[#062f58]">
                            ₱
                            {item.unitPrice.toLocaleString("en-PH", {
                              minimumFractionDigits: 2,
                            })}
                          </span>
                          <span
                            className={`rounded-full px-[10px] py-[3px] font-sans text-[11.5px] font-semibold ${
                              item.qtyAvailable <= 0
                                ? "border border-[#062f58]/30 bg-[#062f58]/10 text-[#062f58]"
                                : isLowOrOut
                                  ? "border border-[#0a5b91]/35 bg-[#a0dbf3]/30 text-[#062f58]"
                                  : "bg-[#309a62]/15 text-[#309a62]"
                            }`}
                          >
                            {formatStockLabel(item.qtyAvailable)}
                          </span>
                        </div>

                        {item.engravingAvailable && (
                          <p className="mt-[8px] font-sans text-[12px] font-medium text-[#0a5b91]">
                            Custom Engraving Available
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => openDrawer(item)}
                        className="mt-[14px] inline-flex h-[40px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#062f58] font-sans text-[14px] font-semibold text-white transition-colors hover:bg-[#0a5b91]"
                      >
                        View &amp; Reserve
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Slide-Over Reservation Drawer (Supports TC-08 Last-Unit Conflict Alternatives) */}
      {activeProduct && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#062f58]/40 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-product-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveProduct(null);
          }}
        >
          <div className="flex h-full w-full max-w-[430px] flex-col overflow-y-auto border-l border-[#a0dbf3] bg-white p-[28px] shadow-[-16px_0_48px_rgba(6,47,88,0.18)]">
            <div className="flex items-center justify-between">
              <span className="font-sans text-[13.5px] font-semibold text-[#0a5b91]">
                Selected Memorial SKU · Bin {activeProduct.warehouseBin}
              </span>
              <button
                type="button"
                onClick={() => setActiveProduct(null)}
                aria-label="Close item drawer"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-[#475569] hover:bg-[#a0dbf3]/20 hover:text-[#062f58]"
              >
                ✕
              </button>
            </div>

            <div className="relative mt-[16px] h-[200px] w-full shrink-0 overflow-hidden rounded-[14px] border border-[#a0dbf3]/60 bg-[#a0dbf3]/10">
              <Image
                src={activeProduct.imagePath}
                alt={activeProduct.productName}
                fill
                sizes="380px"
                className="object-cover"
              />
            </div>

            <h2
              id="drawer-product-title"
              className="mt-[18px] font-serif text-[26px] font-semibold leading-[1.2] text-[#062f58]"
            >
              {activeProduct.productName}
            </h2>

            <p className="mt-[6px] font-mono text-[12.5px] text-[#475569]">
              {activeProduct.sku} · {activeProduct.materialDetail} ·{" "}
              {activeProduct.dimensions}
            </p>

            <p className="mt-[10px] font-sans text-[13.5px] leading-[1.55] text-[#475569]">
              {activeProduct.description}
            </p>

            <div className="mt-[14px] flex items-center justify-between gap-2">
              <span className="font-serif text-[26px] font-semibold text-[#062f58]">
                ₱
                {activeProduct.unitPrice.toLocaleString("en-PH", {
                  minimumFractionDigits: 2,
                })}
              </span>
              <span
                className={`rounded-full px-[11px] py-[4px] font-sans text-[12px] font-semibold ${
                  activeProduct.qtyAvailable <= 1
                    ? "border border-[#0a5b91]/35 bg-[#a0dbf3]/30 text-[#062f58]"
                    : "bg-[#309a62]/15 text-[#309a62]"
                }`}
              >
                {formatStockLabel(activeProduct.qtyAvailable)}
              </span>
            </div>

            <form
              onSubmit={handleRequestHold}
              className="mt-[20px] flex flex-1 flex-col gap-[16px]"
            >
              <div className="flex flex-col gap-[6px]">
                <label
                  htmlFor="drawer-notes"
                  className="font-sans text-[13.5px] font-medium text-[#062f58]"
                >
                  Inscription or customization notes (optional)
                </label>
                <textarea
                  id="drawer-notes"
                  rows={3}
                  value={inscriptionNotes}
                  onChange={(e) => setInscriptionNotes(e.target.value)}
                  placeholder="e.g. name and dates for the nameplate"
                  className="w-full rounded-[10px] border border-[#94a3b8]/80 px-[13px] py-[10px] font-sans text-[14px] text-[#0f172a] placeholder:text-[#64748b] focus:border-[#0a5b91] focus:outline-none focus:ring-2 focus:ring-[#74d0ea]/40"
                />
              </div>

              {(cases.length > 0 || contracts.length > 0) && (
                <div className="flex flex-col gap-[6px]">
                  <label
                    htmlFor="drawer-case"
                    className="font-sans text-[13.5px] font-medium text-[#062f58]"
                  >
                    Link to active case or Pre-Need contract
                  </label>
                  <select
                    id="drawer-case"
                    value={selectedLinkValue}
                    onChange={(e) => setSelectedLinkValue(e.target.value)}
                    className="h-[42px] w-full rounded-[10px] border border-[#94a3b8]/80 bg-white px-[13px] font-sans text-[14px] text-[#0f172a] focus:border-[#0a5b91] focus:outline-none"
                  >
                    {cases.map((fc) => (
                      <option key={fc.caseId} value={`case:${fc.caseId}`}>
                        {fc.caseNumber} · {fc.deceasedFullName}
                      </option>
                    ))}
                    {contracts.map((c) => (
                      <option
                        key={c.contractId}
                        value={`contract:${c.contractId}`}
                      >
                        {c.contractNumber} · {c.planTitle}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {holdConfirmation && (
                <div
                  role="status"
                  className="rounded-[10px] border border-[#309a62]/40 bg-[#309a62]/10 p-3.5 font-sans text-[13px] leading-[1.5] text-[#062f58]"
                >
                  {holdConfirmation}
                </div>
              )}

              {conflictError && (
                <div
                  role="alert"
                  className="rounded-[12px] border border-[#0a5b91] bg-[#a0dbf3]/25 p-3.5 font-sans text-[13px] leading-[1.5] text-[#062f58]"
                >
                  <p className="font-semibold text-[#062f58]">
                    {conflictError}
                  </p>
                  {conflictAlternatives.length > 0 && (
                    <div className="mt-2.5 flex flex-col gap-2">
                      <p className="text-[12px] font-semibold text-[#0a5b91]">
                        Suggested Available Alternatives (TC-08):
                      </p>
                      {conflictAlternatives.map((alt) => (
                        <button
                          key={alt.productId}
                          type="button"
                          onClick={() => openDrawer(alt)}
                          className="flex cursor-pointer items-center justify-between rounded-[8px] border border-[#74d0ea] bg-white px-3 py-2 text-left text-[12.5px] hover:bg-[#a0dbf3]/15"
                        >
                          <span className="font-semibold text-[#062f58]">
                            {alt.productName} ({alt.sku})
                          </span>
                          <span className="font-mono text-[#309a62]">
                            {alt.qtyAvailable} avail · ₱
                            {alt.unitPrice.toLocaleString("en-PH")}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-[44px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#062f58] font-sans text-[14.5px] font-semibold text-white transition-colors hover:bg-[#0a5b91] disabled:opacity-65"
              >
                {submitting
                  ? "Locking Inventory Row..."
                  : "Request Reservation Hold"}
              </button>

              <p className="font-sans text-[12.5px] leading-[1.45] text-[#475569]">
                Uses an ACID row lock (SELECT ... FOR UPDATE) in MySQL so two
                customers can never claim the same final unit.
              </p>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
