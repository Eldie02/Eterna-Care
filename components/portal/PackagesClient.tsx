"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { emitDatabaseSync } from "@/lib/utils/client-sync";
import type { CustomerRecord, FuneralPackageRecord } from "@/types/domain";

type BillingView = "at-need" | "pre-need";

const COMPARISON_ROWS = [
  {
    feature: "Viewing Chapel & Wake Duration",
    standard: "3-day home or standard chapel",
    heritage: "4-day private Chapel A or B",
    executive: "5-day Premier Sanctuary Chapel D",
  },
  {
    feature: "Casket Selection Included",
    standard: "Standard metal / wood finish",
    heritage: "Classic Mahogany (CSK-MAH-01)",
    executive: "Narra Heritage or Pearl-White Steel",
  },
  {
    feature: "Floral Tributes & Vigil Candles",
    standard: "Basic floral stand & candles",
    heritage: "Fresh white lilies & vigil table",
    executive: "Full sanctuary floral architecture",
  },
  {
    feature: "DOH-Licensed Embalming & P.D. 856",
    standard: "Included",
    heritage: "Included",
    executive: "Included + priority processing",
  },
  {
    feature: "Hearse & Ceremonial Escort",
    standard: "Mati City hearse transfer",
    heritage: "Ceremonial hearse + director",
    executive: "Full escort team & family van",
  },
  {
    feature: "Memorial Keepsake (Urn / Marker)",
    standard: "Optional add-on",
    heritage: "Custom engraved nameplate",
    executive: "Granite marker or ceramic urn",
  },
  {
    feature: "Family Portal, SMS Alerts & QR Ph",
    standard: "Included",
    heritage: "Included",
    executive: "Included + 24/7 concierge",
  },
] as const;

const OPTIONAL_ADDONS = [
  {
    id: "extra-day",
    name: "Additional Viewing Chapel Day",
    detail: "Extend chapel reservation & utilities by 24 hours",
    price: 6500,
  },
  {
    id: "floral-upgrade",
    name: "White Lily & Chrysanthemum Altar Arch",
    detail: "Fresh Mati City floral arch & aisle arrangements",
    price: 5500,
  },
  {
    id: "marble-urn",
    name: "Carrara Marble Keepsake Urn (URN-MRB-02)",
    detail: "Solid sculpted white marble vessel (3.5 L)",
    price: 8200,
  },
  {
    id: "granite-marker",
    name: "Engraved Charcoal Granite Marker (GRV-GRN-01)",
    detail: "60×40 cm beveled lawn plaque with custom inscription",
    price: 9500,
  },
  {
    id: "livestream",
    name: "Private Family Livestream Tribute",
    detail: "HD link for OFW & overseas relatives",
    price: 3500,
  },
] as const;

export function PackagesClient() {
  const [packages, setPackages] = useState<FuneralPackageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [billingView, setBillingView] = useState<BillingView>("at-need");
  const [inclusionsPkg, setInclusionsPkg] =
    useState<FuneralPackageRecord | null>(null);
  const [estimatorBaseId, setEstimatorBaseId] = useState<number>(2);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);

  const [bookingPkgId, setBookingPkgId] = useState<number | null>(null);
  const [bookingPkgName, setBookingPkgName] = useState<string | null>(null);
  const [bookingEstimate, setBookingEstimate] = useState<number | null>(null);
  const [familyName, setFamilyName] = useState("");
  const [familyPhone, setFamilyPhone] = useState("");
  const [bookingNotes, setBookingNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [bookingNotice, setBookingNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [pkgRes, meRes] = await Promise.all([
        fetch("/api/packages", { cache: "no-store" }),
        fetch("/api/auth/me", { cache: "no-store" }),
      ]);
      if (pkgRes.ok) {
        const json = (await pkgRes.json()) as {
          packages: FuneralPackageRecord[];
        };
        setPackages(json.packages || []);
        if (json.packages?.length) {
          const heritage =
            json.packages.find((p) => p.serviceTier === "HERITAGE") ||
            json.packages[0];
          setEstimatorBaseId(heritage.packageId);
        }
      }
      if (meRes.ok) {
        const meJson = (await meRes.json()) as {
          customer: CustomerRecord | null;
          user: { fullName: string; mobileNo: string | null } | null;
        };
        setFamilyName(
          meJson.customer?.fullName || meJson.user?.fullName || ""
        );
        setFamilyPhone(
          meJson.customer?.mobileNo || meJson.user?.mobileNo || ""
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const estimatorBase =
    packages.find((p) => p.packageId === estimatorBaseId) ?? packages[0];

  const addonsTotal = useMemo(
    () =>
      OPTIONAL_ADDONS.filter((a) => selectedAddons.includes(a.id)).reduce(
        (sum, a) => sum + a.price,
        0
      ),
    [selectedAddons]
  );

  const grandTotal = (estimatorBase?.basePrice ?? 85000) + addonsTotal;
  const monthlyEstimate = Math.round(grandTotal / 36);

  function toggleAddon(id: string) {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function openSelectionModal(
    pkgId: number,
    pkgName: string,
    totalPhp: number
  ) {
    setInclusionsPkg(null);
    setBookingNotice(null);
    setBookingPkgId(pkgId);
    setBookingPkgName(pkgName);
    setBookingEstimate(totalPhp);
  }

  async function handleBookingSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setBookingNotice(null);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactName: familyName,
          contactPhone: familyPhone,
          inquiryType:
            billingView === "pre-need" ? "PRE_NEED_INQUIRY" : "PACKAGE_QUOTE",
          preferredPackageId: bookingPkgId,
          estimatedAmount: bookingEstimate,
          notes:
            bookingNotes ||
            `Selected ${bookingPkgName} (${billingView === "pre-need" ? "36-Month Pre-Need" : "At-Need"})`,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        inquiry?: { inquiryId: number };
      };
      if (!res.ok || !data.ok) {
        setBookingNotice(data.error || "Unable to submit package inquiry.");
        return;
      }

      emitDatabaseSync("inquiries");
      setBookingNotice(
        `Package inquiry #${data.inquiry?.inquiryId} saved to MySQL (${bookingPkgName}, estimated ₱${(
          bookingEstimate ?? 0
        ).toLocaleString("en-PH", { minimumFractionDigits: 2 })}). Visible now in ACT-02 Operations Inbox.`
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-[36px] md:px-10">
      {/* Header + Billing View Switcher */}
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <div className="flex items-center gap-[10px]">
            <span
              aria-hidden="true"
              className="inline-block h-[2px] w-[24px] bg-[#0a5b91]"
            />
            <span className="font-sans text-[12.5px] font-semibold tracking-[0.04em] text-[#0a5b91]">
              TRANSPARENT SERVICE PACKAGES
            </span>
          </div>
          <h1 className="mt-2 font-serif text-[32px] font-semibold leading-[1.16] text-[#062f58] sm:text-[38px]">
            Compare Funeral Service Packages
          </h1>
          <p className="mt-2 max-w-[640px] font-sans text-[15px] leading-[1.6] text-[#475569]">
            Clear, itemized Philippine Peso pricing loaded directly from MySQL
            with no hidden chapel fees. Compare full at-need packages or view
            36-month R.A. 9829 pre-need monthly estimates.
          </p>
        </div>

        {/* At-Need vs Pre-Need Billing Toggle */}
        <div
          role="tablist"
          aria-label="Package pricing mode"
          className="inline-grid grid-cols-2 rounded-[12px] border border-[#a0dbf3] bg-white p-[5px] shadow-[0_4px_14px_rgba(6,47,88,0.05)]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={billingView === "at-need"}
            onClick={() => setBillingView("at-need")}
            className={`h-[38px] cursor-pointer rounded-[8px] px-4 font-sans text-[13.5px] font-semibold transition-all ${
              billingView === "at-need"
                ? "bg-[#062f58] text-white shadow-xs"
                : "text-[#475569] hover:text-[#062f58]"
            }`}
          >
            At-Need Full Price
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={billingView === "pre-need"}
            onClick={() => setBillingView("pre-need")}
            className={`h-[38px] cursor-pointer rounded-[8px] px-4 font-sans text-[13.5px] font-semibold transition-all ${
              billingView === "pre-need"
                ? "bg-[#062f58] text-white shadow-xs"
                : "text-[#475569] hover:text-[#062f58]"
            }`}
          >
            36-Month Pre-Need
          </button>
        </div>
      </div>

      {/* 3 Full Package Cards */}
      {loading ? (
        <div className="mt-[28px] grid grid-cols-1 gap-[24px] lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-[430px] animate-pulse rounded-[18px] border border-[#a0dbf3]/60 bg-[#a0dbf3]/15"
            />
          ))}
        </div>
      ) : (
        <section
          aria-label="Funeral service package tiers"
          className="mt-[28px] grid grid-cols-1 gap-[24px] lg:grid-cols-3"
        >
          {packages.map((pkg) => {
            const isFeatured = Boolean(pkg.badgeLabel);
            const monthly = Math.round(pkg.basePrice / 36);
            const priceFormatted = `₱${pkg.basePrice.toLocaleString("en-PH", {
              minimumFractionDigits: 2,
            })}`;
            return (
              <article
                key={pkg.packageId}
                className={`flex flex-col overflow-hidden rounded-[18px] border bg-white transition-shadow hover:shadow-[0_16px_38px_rgba(6,47,88,0.11)] ${
                  isFeatured
                    ? "border-[#0a5b91] shadow-[0_12px_32px_rgba(6,47,88,0.09)] ring-1 ring-[#74d0ea]/50"
                    : "border-[#a0dbf3]/80 shadow-[0_8px_24px_rgba(6,47,88,0.05)]"
                }`}
              >
                <div className="relative h-[180px] w-full overflow-hidden">
                  <Image
                    src={pkg.imagePath}
                    alt={pkg.packageName}
                    fill
                    loading="eager"
                    sizes="(max-width: 1024px) 100vw, 384px"
                    className="object-cover"
                  />
                  {pkg.badgeLabel && (
                    <span className="absolute right-[14px] top-[14px] rounded-full bg-[#309a62] px-[11px] py-[4px] font-sans text-[11.5px] font-semibold text-white shadow-sm">
                      {pkg.badgeLabel}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-[24px]">
                  <div>
                    <h2 className="font-sans text-[18px] font-semibold text-[#062f58]">
                      {pkg.packageName}
                    </h2>

                    {billingView === "at-need" ? (
                      <div className="mt-[8px]">
                        <p className="font-serif text-[32px] font-semibold leading-tight text-[#062f58]">
                          {priceFormatted}
                        </p>
                        <p className="mt-1 font-sans text-[12.5px] text-[#0a5b91]">
                          Or est. ₱{monthly.toLocaleString("en-PH")}/mo over 36
                          months
                        </p>
                      </div>
                    ) : (
                      <div className="mt-[8px]">
                        <p className="font-serif text-[32px] font-semibold leading-tight text-[#0a5b91]">
                          ₱{monthly.toLocaleString("en-PH")}
                          <span className="font-sans text-[14px] font-medium text-[#475569]">
                            {" "}
                            / month
                          </span>
                        </p>
                        <p className="mt-1 font-sans text-[12.5px] text-[#475569]">
                          36-month contract value: {priceFormatted} (R.A. 9829
                          admin record)
                        </p>
                      </div>
                    )}

                    <ul className="mt-[16px] flex flex-col gap-[9px]">
                      {pkg.inclusions.slice(0, 4).map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-[8px] font-sans text-[13.5px] leading-[1.45] text-[#475569]"
                        >
                          <span
                            aria-hidden="true"
                            className="mt-0.5 font-bold text-[#309a62]"
                          >
                            ✓
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-[22px] grid grid-cols-2 gap-[10px]">
                    <button
                      type="button"
                      onClick={() => setInclusionsPkg(pkg)}
                      className="inline-flex h-[40px] cursor-pointer items-center justify-center rounded-[10px] border border-[#0a5b91]/35 bg-white px-3 font-sans text-[13.5px] font-semibold text-[#062f58] transition-colors hover:border-[#0a5b91] hover:bg-[#a0dbf3]/20"
                    >
                      Full Inclusions
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openSelectionModal(
                          pkg.packageId,
                          pkg.packageName,
                          pkg.basePrice
                        )
                      }
                      className="inline-flex h-[40px] cursor-pointer items-center justify-center rounded-[10px] bg-[#062f58] px-3 font-sans text-[13.5px] font-semibold text-white transition-colors hover:bg-[#0a5b91]"
                    >
                      Select Package
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Side-by-Side Inclusions Comparison Matrix */}
      <section className="mt-[40px] overflow-hidden rounded-[20px] border border-[#a0dbf3]/80 bg-white shadow-[0_10px_28px_rgba(6,47,88,0.05)]">
        <div className="border-b border-[#a0dbf3]/50 px-[24px] py-[18px]">
          <h2 className="font-serif text-[22px] font-semibold text-[#062f58]">
            Side-by-Side Package Comparison
          </h2>
          <p className="mt-0.5 font-sans text-[13.5px] text-[#475569]">
            Every package includes R.A. 10173 privacy protection, P.D. 856
            permit tracking, and transparent PHP official receipts.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#a0dbf3]/60 bg-[#a0dbf3]/15 font-sans text-[12.5px] font-semibold text-[#062f58]">
                <th className="px-[24px] py-[14px]">INCLUSION / SERVICE</th>
                <th className="px-[18px] py-[14px]">
                  Standard Dignity (₱45k)
                </th>
                <th className="bg-[#a0dbf3]/30 px-[18px] py-[14px] text-[#062f58]">
                  Heritage Memorial (₱85k) ★
                </th>
                <th className="px-[18px] py-[14px]">
                  Memorial Executive (₱145k)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#a0dbf3]/35 font-sans text-[13.5px]">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature}>
                  <td className="px-[24px] py-[13px] font-semibold text-[#062f58]">
                    {row.feature}
                  </td>
                  <td className="px-[18px] py-[13px] text-[#475569]">
                    {row.standard}
                  </td>
                  <td className="bg-[#a0dbf3]/14 px-[18px] py-[13px] font-medium text-[#062f58]">
                    {row.heritage}
                  </td>
                  <td className="px-[18px] py-[13px] text-[#475569]">
                    {row.executive}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Interactive Optional Add-On & Cost Estimator */}
      <section className="mt-[36px] grid grid-cols-1 gap-[24px] lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-[20px] border border-[#a0dbf3]/80 bg-white p-[26px] shadow-[0_8px_24px_rgba(6,47,88,0.05)]">
          <p className="font-sans text-[11.5px] font-semibold tracking-[0.06em] text-[#0a5b91]">
            CUSTOMIZE YOUR ARRANGEMENT
          </p>
          <h2 className="mt-1 font-serif text-[24px] font-semibold text-[#062f58]">
            Package &amp; Add-On Estimator
          </h2>
          <p className="mt-1 font-sans text-[13.5px] text-[#475569]">
            Choose a base tier and toggle optional memorials to preview an
            itemized Mati City service estimate.
          </p>

          <div className="mt-[18px] grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {packages.map((pkg) => {
              const active = pkg.packageId === estimatorBaseId;
              return (
                <button
                  key={pkg.packageId}
                  type="button"
                  onClick={() => setEstimatorBaseId(pkg.packageId)}
                  className={`cursor-pointer rounded-[12px] border px-3.5 py-3 text-left transition-all ${
                    active
                      ? "border-[#062f58] bg-[#a0dbf3]/22 ring-1 ring-[#74d0ea]"
                      : "border-[#a0dbf3]/70 bg-white hover:border-[#0a5b91]"
                  }`}
                >
                  <p className="font-sans text-[13px] font-semibold text-[#062f58]">
                    {pkg.packageName.replace(" Package", "")}
                  </p>
                  <p className="mt-0.5 font-serif text-[16px] font-semibold text-[#0a5b91]">
                    ₱{pkg.basePrice.toLocaleString("en-PH")}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="mt-[18px] flex flex-col gap-[10px]">
            {OPTIONAL_ADDONS.map((addon) => {
              const checked = selectedAddons.includes(addon.id);
              return (
                <label
                  key={addon.id}
                  className={`flex cursor-pointer items-center justify-between gap-3 rounded-[12px] border px-[15px] py-[12px] transition-colors select-none ${
                    checked
                      ? "border-[#0a5b91] bg-[#a0dbf3]/16"
                      : "border-[#a0dbf3]/65 bg-white hover:border-[#74d0ea]"
                  }`}
                >
                  <div className="flex items-start gap-[10px]">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAddon(addon.id)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 inline-flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border text-[11px] font-bold ${
                        checked
                          ? "border-[#309a62] bg-[#309a62] text-white"
                          : "border-[#94a3b8] bg-white text-transparent"
                      }`}
                    >
                      ✓
                    </span>
                    <div>
                      <p className="font-sans text-[14px] font-semibold text-[#062f58]">
                        {addon.name}
                      </p>
                      <p className="font-sans text-[12.5px] text-[#475569]">
                        {addon.detail}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-sans text-[13.5px] font-semibold text-[#0a5b91]">
                    +₱{addon.price.toLocaleString("en-PH")}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        <aside className="flex flex-col justify-between rounded-[20px] border border-[#062f58]/20 bg-[#062f58] p-[26px] text-white shadow-[0_18px_44px_rgba(6,47,88,0.18)]">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#74d0ea]/45 bg-white/10 px-3 py-1 font-sans text-[11.5px] font-semibold text-[#a0dbf3]">
              Live Itemized Estimate
            </span>
            <h3 className="mt-3 font-serif text-[24px] font-semibold text-white">
              {estimatorBase?.packageName || "Heritage Memorial Package"}
            </h3>

            <div className="mt-5 flex flex-col gap-2.5 border-y border-white/15 py-4 font-sans text-[13.5px]">
              <div className="flex justify-between gap-2">
                <span className="text-[#a0dbf3]">Base package</span>
                <span className="font-semibold text-white">
                  ₱
                  {(estimatorBase?.basePrice ?? 85000).toLocaleString("en-PH", {
                    minimumFractionDigits: 2,
                  })}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#a0dbf3]">
                  Selected add-ons ({selectedAddons.length})
                </span>
                <span className="font-semibold text-white">
                  ₱{addonsTotal.toLocaleString("en-PH")}.00
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#a0dbf3]">36-Month Pre-Need est.</span>
                <span className="font-semibold text-[#74d0ea]">
                  ~₱{monthlyEstimate.toLocaleString("en-PH")} / mo
                </span>
              </div>
            </div>

            <div className="mt-5 flex items-baseline justify-between gap-2">
              <span className="font-sans text-[14.5px] text-[#a0dbf3]">
                Estimated Total
              </span>
              <span className="font-serif text-[32px] font-semibold text-white">
                ₱{grandTotal.toLocaleString("en-PH")}.00
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={() =>
                openSelectionModal(
                  estimatorBase?.packageId ?? 2,
                  `${estimatorBase?.packageName || "Heritage Memorial Package"}${
                    selectedAddons.length
                      ? ` + ${selectedAddons.length} Add-On(s)`
                      : ""
                  }`,
                  grandTotal
                )
              }
              className="inline-flex h-[44px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-white font-sans text-[14.5px] font-semibold text-[#062f58] transition-colors hover:bg-[#a0dbf3]"
            >
              Request Arrangement With Estimate
            </button>
            <Link
              href="/portal/catalog"
              className="inline-flex h-[42px] w-full items-center justify-center rounded-[10px] border border-[#74d0ea]/45 bg-white/10 font-sans text-[13.5px] font-semibold text-white transition-colors hover:bg-white/20"
            >
              Browse Caskets &amp; Urns in Catalog
            </Link>
          </div>
        </aside>
      </section>

      {/* Full Inclusions Modal */}
      {inclusionsPkg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#062f58]/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pkg-inclusions-title"
        >
          <div className="w-full max-w-[540px] overflow-hidden rounded-[20px] border border-[#a0dbf3] bg-white shadow-[0_24px_64px_rgba(6,47,88,0.25)]">
            <div className="relative h-[180px] w-full">
              <Image
                src={inclusionsPkg.imagePath}
                alt={inclusionsPkg.packageName}
                fill
                sizes="540px"
                className="object-cover"
              />
              <button
                type="button"
                onClick={() => setInclusionsPkg(null)}
                aria-label="Close inclusions dialog"
                className="absolute right-3 top-3 inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#062f58] shadow-sm hover:bg-white"
              >
                ✕
              </button>
            </div>
            <div className="p-6">
              <div className="flex items-baseline justify-between gap-3">
                <h3
                  id="pkg-inclusions-title"
                  className="font-serif text-[24px] font-semibold text-[#062f58]"
                >
                  {inclusionsPkg.packageName}
                </h3>
                <span className="font-serif text-[22px] font-semibold text-[#0a5b91]">
                  ₱
                  {inclusionsPkg.basePrice.toLocaleString("en-PH", {
                    minimumFractionDigits: 2,
                  })}
                </span>
              </div>
              <ul className="mt-4 flex flex-col gap-2.5">
                {inclusionsPkg.inclusions.map((inc) => (
                  <li
                    key={inc}
                    className="flex items-start gap-2.5 font-sans text-[14px] leading-[1.5] text-[#475569]"
                  >
                    <span className="mt-0.5 font-bold text-[#309a62]">✓</span>
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setInclusionsPkg(null)}
                  className="h-[42px] cursor-pointer rounded-[10px] border border-[#a0dbf3] px-4 font-sans text-[14px] font-medium text-[#062f58] hover:bg-[#a0dbf3]/20"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openSelectionModal(
                      inclusionsPkg.packageId,
                      inclusionsPkg.packageName,
                      inclusionsPkg.basePrice
                    )
                  }
                  className="h-[42px] cursor-pointer rounded-[10px] bg-[#062f58] px-5 font-sans text-[14px] font-semibold text-white hover:bg-[#0a5b91]"
                >
                  Select This Package
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Package Selection Modal */}
      {bookingPkgName && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#062f58]/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pkg-select-title"
        >
          <div className="w-full max-w-[460px] rounded-[20px] border border-[#a0dbf3] bg-white p-6 shadow-[0_24px_64px_rgba(6,47,88,0.25)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="rounded-full bg-[#a0dbf3]/25 px-2.5 py-0.5 font-sans text-[11.5px] font-semibold text-[#0a5b91]">
                  Estimated ₱{(bookingEstimate ?? 0).toLocaleString("en-PH")}.00
                </span>
                <h3
                  id="pkg-select-title"
                  className="mt-2 font-serif text-[23px] font-semibold text-[#062f58]"
                >
                  {bookingPkgName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBookingPkgName(null)}
                aria-label="Close selection dialog"
                className="cursor-pointer rounded-lg p-1.5 text-[#475569] hover:bg-[#a0dbf3]/20"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleBookingSubmit}
              className="mt-4 flex flex-col gap-3.5"
            >
              <div className="flex flex-col gap-1">
                <label className="font-sans text-[13px] font-medium text-[#062f58]">
                  Family representative
                </label>
                <input
                  type="text"
                  value={familyName}
                  onChange={(e) => setFamilyName(e.target.value)}
                  required
                  className="h-[42px] rounded-[10px] border border-[#94a3b8]/80 px-3.5 font-sans text-[14px] text-[#0f172a] focus:border-[#0a5b91] focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="font-sans text-[13px] font-medium text-[#062f58]">
                  Mobile number (SMS confirmation)
                </label>
                <input
                  type="tel"
                  value={familyPhone}
                  onChange={(e) => setFamilyPhone(e.target.value)}
                  required
                  className="h-[42px] rounded-[10px] border border-[#94a3b8]/80 px-3.5 font-sans text-[14px] text-[#0f172a] focus:border-[#0a5b91] focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="font-sans text-[13px] font-medium text-[#062f58]">
                  Notes (optional)
                </label>
                <input
                  type="text"
                  value={bookingNotes}
                  onChange={(e) => setBookingNotes(e.target.value)}
                  placeholder="Preferred chapel or viewing dates"
                  className="h-[42px] rounded-[10px] border border-[#94a3b8]/80 px-3.5 font-sans text-[14px] text-[#0f172a] focus:border-[#0a5b91] focus:outline-none"
                />
              </div>

              {bookingNotice && (
                <div
                  role="status"
                  className="rounded-[10px] border border-[#309a62]/40 bg-[#309a62]/10 p-3 font-sans text-[13px] leading-[1.5] text-[#062f58]"
                >
                  {bookingNotice}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 inline-flex h-[44px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#062f58] font-sans text-[14.5px] font-semibold text-white hover:bg-[#0a5b91] disabled:opacity-65"
              >
                {submitting ? "Saving to MySQL..." : "Confirm Package Inquiry"}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
