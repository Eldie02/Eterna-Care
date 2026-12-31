"use client";

import Image from "next/image";
import { FormEvent, useMemo, useState } from "react";
import {
  CATALOG_PRODUCTS,
  type CatalogCategory,
  type CatalogMaterial,
  type CatalogProduct,
} from "@/lib/portal-data";

const ALL_CATEGORIES: readonly CatalogCategory[] = [
  "Caskets",
  "Urns",
  "Gravestones & Plaques",
];

const ALL_MATERIALS: readonly CatalogMaterial[] = [
  "Hardwood",
  "Metal",
  "Marble",
  "Granite",
];

export function MemorialCatalogClient() {
  const [search, setSearch] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<
    CatalogCategory[]
  >([]);
  const [selectedMaterials, setSelectedMaterials] = useState<CatalogMaterial[]>(
    []
  );
  const [minPrice, setMinPrice] = useState("3000");
  const [maxPrice, setMaxPrice] = useState("150000");
  const [inStockOnly, setInStockOnly] = useState(true);

  const [activeProduct, setActiveProduct] = useState<CatalogProduct | null>(
    null
  );
  const [inscriptionNotes, setInscriptionNotes] = useState("");
  const [linkedCase, setLinkedCase] = useState(
    "EC-SVC-2026-0041 · Roberto Santos"
  );
  const [holdConfirmation, setHoldConfirmation] = useState<string | null>(null);

  function toggleCategory(cat: CatalogCategory) {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  }

  function toggleMaterial(mat: CatalogMaterial) {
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
    setInStockOnly(true);
  }

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const min = Number(minPrice.replace(/[^0-9.]/g, "")) || 0;
    const max = Number(maxPrice.replace(/[^0-9.]/g, "")) || Infinity;

    return CATALOG_PRODUCTS.filter((item) => {
      if (inStockOnly && item.stock <= 0) return false;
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
      if (item.price < min || item.price > max) return false;
      if (q) {
        const haystack =
          `${item.name} ${item.sku} ${item.materialDetail} ${item.category} ${item.description}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    search,
    selectedCategories,
    selectedMaterials,
    minPrice,
    maxPrice,
    inStockOnly,
  ]);

  function openDrawer(product: CatalogProduct) {
    setActiveProduct(product);
    setInscriptionNotes("");
    setHoldConfirmation(null);
  }

  function handleRequestHold(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeProduct) return;
    setHoldConfirmation(
      `Reservation hold requested for ${activeProduct.name} (${activeProduct.sku}) linked to ${linkedCase}. Our staff will confirm via SMS — no payment taken at this step.`
    );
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
            Choose, at your own pace, a resting place and remembrance for your
            loved one.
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
              search) && (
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
          {filteredProducts.length === 0 ? (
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
              {filteredProducts.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-[18px] border border-[#a0dbf3]/80 bg-white p-[16px] shadow-[0_8px_24px_rgba(6,47,88,0.05)] transition-all hover:border-[#74d0ea] hover:shadow-[0_14px_34px_rgba(6,47,88,0.1)]"
                >
                  {/* Actual Studio Product Photo */}
                  <div className="relative h-[170px] w-full overflow-hidden rounded-[12px] border border-[#a0dbf3]/45 bg-[#a0dbf3]/10">
                    <Image
                      src={item.image}
                      alt={item.imageAlt}
                      fill
                      loading="eager"
                      sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 340px"
                      className="object-cover"
                    />
                  </div>

                  <div className="mt-[14px] flex flex-1 flex-col justify-between">
                    <div>
                      <h3 className="font-sans text-[16px] font-semibold text-[#062f58]">
                        {item.name}
                      </h3>
                      <p className="mt-[3px] font-mono text-[11.5px] text-[#475569]">
                        {item.sku} · {item.materialDetail} · {item.dimensions}
                      </p>

                      <div className="mt-[12px] flex flex-wrap items-center justify-between gap-2">
                        <span className="font-serif text-[20px] font-semibold text-[#062f58]">
                          {item.priceFormatted}
                        </span>
                        <span
                          className={`rounded-full px-[10px] py-[3px] font-sans text-[11.5px] font-semibold ${
                            item.limited
                              ? "border border-amber-200 bg-amber-50 text-amber-800"
                              : "bg-[#309a62]/15 text-[#309a62]"
                          }`}
                        >
                          {item.stockLabel}
                        </span>
                      </div>

                      {item.engraving && (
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
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Slide-Over Reservation Drawer (Matches Figma 4:1042) */}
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
                Selected item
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
                src={activeProduct.image}
                alt={activeProduct.imageAlt}
                fill
                sizes="380px"
                className="object-cover"
              />
            </div>

            <h2
              id="drawer-product-title"
              className="mt-[18px] font-serif text-[26px] font-semibold leading-[1.2] text-[#062f58]"
            >
              {activeProduct.name}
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
                {activeProduct.priceFormatted}
              </span>
              <span
                className={`rounded-full px-[11px] py-[4px] font-sans text-[12px] font-semibold ${
                  activeProduct.limited
                    ? "border border-amber-200 bg-amber-50 text-amber-800"
                    : "bg-[#309a62]/15 text-[#309a62]"
                }`}
              >
                {activeProduct.stockLabel}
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

              <div className="flex flex-col gap-[6px]">
                <label
                  htmlFor="drawer-case"
                  className="font-sans text-[13.5px] font-medium text-[#062f58]"
                >
                  Link to active case
                </label>
                <select
                  id="drawer-case"
                  value={linkedCase}
                  onChange={(e) => setLinkedCase(e.target.value)}
                  className="h-[42px] w-full rounded-[10px] border border-[#94a3b8]/80 bg-white px-[13px] font-sans text-[14px] text-[#0f172a] focus:border-[#0a5b91] focus:outline-none focus:ring-2 focus:ring-[#74d0ea]/40"
                >
                  <option value="EC-SVC-2026-0041 · Roberto Santos">
                    EC-SVC-2026-0041 · Roberto Santos
                  </option>
                  <option value="IC-PN-2026-8821 · 36-Month Heritage Advance Plan">
                    IC-PN-2026-8821 · 36-Month Heritage Advance Plan
                  </option>
                </select>
              </div>

              {holdConfirmation && (
                <div
                  role="status"
                  className="rounded-[10px] border border-[#309a62]/40 bg-[#309a62]/10 p-3.5 font-sans text-[13px] leading-[1.5] text-[#062f58]"
                >
                  {holdConfirmation}
                </div>
              )}

              <button
                type="submit"
                className="inline-flex h-[44px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#062f58] font-sans text-[14.5px] font-semibold text-white transition-colors hover:bg-[#0a5b91]"
              >
                Request Reservation Hold
              </button>

              <p className="font-sans text-[12.5px] leading-[1.45] text-[#475569]">
                A hold is confirmed by our staff. No payment is taken at this
                step.
              </p>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
