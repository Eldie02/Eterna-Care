"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const PORTAL_LINKS = [
  { label: "Home", href: "/portal", matchExact: true },
  { label: "Funeral Packages", href: "/portal/packages", matchExact: false },
  { label: "Memorial Catalog", href: "/portal/catalog", matchExact: false },
  { label: "My Arrangements", href: "/portal/arrangements", matchExact: false },
  {
    label: "Pre-Need & Payments",
    href: "/portal/pre-need",
    matchExact: false,
    extraMatches: ["/portal/checkout"],
  },
] as const;

export function PortalNavbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  function isLinkActive(item: (typeof PORTAL_LINKS)[number]): boolean {
    if (item.matchExact) return pathname === item.href;
    if (pathname.startsWith(item.href)) return true;
    if ("extraMatches" in item && item.extraMatches) {
      return item.extraMatches.some((p) => pathname.startsWith(p));
    }
    return false;
  }

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-[#a0dbf3]/65 bg-white/95 backdrop-blur-md">
        <nav
          aria-label="Family portal navigation"
          className="mx-auto flex h-[74px] w-full max-w-[1440px] items-center justify-between gap-3 px-5 lg:px-8"
        >
          {/* Brand Lockup */}
          <Link
            href="/portal"
            className="inline-flex shrink-0 items-center gap-[9px] rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#74d0ea]"
          >
            <span className="inline-flex h-[34px] w-[40px] shrink-0 items-center justify-center">
              <Image
                src="/images/eternacare-logo.svg"
                alt="EternaCare logo"
                width={175}
                height={150}
                unoptimized
                className="h-full w-auto object-contain"
                priority
              />
            </span>
            <span className="flex flex-col leading-tight whitespace-nowrap">
              <span className="font-serif text-[19px] font-semibold tracking-[-0.01em] text-[#062f58]">
                EternaCare
              </span>
              <span className="font-sans text-[10.5px] font-normal text-[#475569]">
                MCC Funeral Corp. • Mati City
              </span>
            </span>
          </Link>

          {/* Center Navigation Links with Clear Active Segment Highlight */}
          <div className="hidden items-center gap-[4px] xl:flex">
            {PORTAL_LINKS.map((item) => {
              const active = isLinkActive(item);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex shrink-0 flex-col items-center whitespace-nowrap rounded-[10px] px-[12px] py-[8px] font-sans text-[13.5px] transition-colors ${
                    active
                      ? "bg-[#a0dbf3]/25 font-semibold text-[#062f58]"
                      : "font-medium text-[#475569] hover:bg-[#a0dbf3]/12 hover:text-[#062f58]"
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-[3px] h-[2.5px] w-[26px] rounded-full bg-[#0a5b91] transition-all duration-200 ${
                      active ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"
                    }`}
                  />
                </Link>
              );
            })}
          </div>

          {/* Right Assistance & Account */}
          <div className="hidden shrink-0 items-center gap-[12px] md:flex">
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-[6px] whitespace-nowrap rounded-full border border-[#309a62]/35 bg-[#309a62]/10 px-[11px] py-[5px] font-sans text-[12px] font-semibold text-[#062f58] transition-colors hover:bg-[#309a62]/20"
            >
              <span
                aria-hidden="true"
                className="inline-block size-[7px] shrink-0 rounded-full bg-[#309a62]"
              />
              24/7 Assistance
            </button>

            <div className="flex shrink-0 items-center gap-2 whitespace-nowrap border-l border-[#a0dbf3]/60 pl-[12px]">
              <Link
                href="/portal/arrangements"
                className="font-sans text-[13px] font-medium text-[#062f58] hover:text-[#0a5b91]"
              >
                Maria Santos
              </Link>
              <Link
                href="/login"
                className="rounded-md border border-[#a0dbf3]/80 px-2 py-0.5 font-sans text-[11.5px] font-medium text-[#0a5b91] transition-colors hover:border-[#0a5b91] hover:bg-[#a0dbf3]/20"
              >
                Switch
              </Link>
            </div>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex cursor-pointer items-center justify-center rounded-[10px] border border-[#a0dbf3] bg-white px-3.5 py-2 font-sans text-sm font-medium text-[#062f58] xl:hidden"
            aria-expanded={menuOpen}
            aria-controls="portal-mobile-nav"
          >
            {menuOpen ? "Close" : "Menu"}
          </button>
        </nav>

        {/* Mobile Drawer */}
        {menuOpen && (
          <div
            id="portal-mobile-nav"
            className="border-t border-[#a0dbf3]/50 bg-white px-6 pb-6 pt-4 xl:hidden"
          >
            <div className="flex flex-col gap-2">
              {PORTAL_LINKS.map((item) => {
                const active = isLinkActive(item);
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMenuOpen(false)}
                    className={`flex items-center justify-between rounded-[10px] px-3.5 py-2.5 font-sans text-[14.5px] ${
                      active
                        ? "bg-[#a0dbf3]/25 font-semibold text-[#062f58]"
                        : "font-medium text-[#475569] hover:bg-[#a0dbf3]/12"
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && (
                      <span className="inline-block size-[7px] rounded-full bg-[#0a5b91]" />
                    )}
                  </Link>
                );
              })}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#a0dbf3]/50 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setHelpOpen(true);
                  }}
                  className="inline-flex cursor-pointer items-center gap-[7px] rounded-full border border-[#309a62]/35 bg-[#309a62]/10 px-3 py-1.5 font-sans text-[12px] font-semibold text-[#062f58]"
                >
                  <span className="inline-block size-[7px] rounded-full bg-[#309a62]" />
                  24/7 Mati Assistance
                </button>
                <Link
                  href="/"
                  onClick={() => setMenuOpen(false)}
                  className="font-sans text-[13px] font-medium text-[#0a5b91] hover:underline"
                >
                  Back to Main Site
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* 24/7 Mati Assistance Modal */}
      {helpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#062f58]/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mati-help-title"
        >
          <div className="w-full max-w-[440px] rounded-[20px] border border-[#a0dbf3] bg-white p-6 shadow-[0_24px_60px_rgba(6,47,88,0.22)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#309a62]/15 px-2.5 py-0.5 font-sans text-[11.5px] font-semibold text-[#309a62]">
                  <span className="inline-block size-[6px] rounded-full bg-[#309a62]" />
                  On-Call 24/7
                </span>
                <h2
                  id="mati-help-title"
                  className="mt-2 font-serif text-[22px] font-semibold text-[#062f58]"
                >
                  Mati City Family Assistance Desk
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="cursor-pointer rounded-lg p-1.5 text-[#475569] hover:bg-[#a0dbf3]/20 hover:text-[#062f58]"
                aria-label="Close assistance dialog"
              >
                ✕
              </button>
            </div>
            <p className="mt-2 font-sans text-[14px] leading-[1.6] text-[#475569]">
              Licensed funeral directors and intake staff are ready to assist
              your family any hour of the day or night.
            </p>
            <div className="mt-4 flex flex-col gap-2.5 rounded-[14px] border border-[#a0dbf3]/70 bg-[#a0dbf3]/15 p-4 font-sans text-[13.5px]">
              <div className="flex justify-between gap-2">
                <span className="text-[#475569]">Branch</span>
                <span className="font-semibold text-[#062f58]">
                  MCC Funeral Corp. — Menzi, Mati City
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#475569]">24/7 Hotline</span>
                <a
                  href="tel:+639170000000"
                  className="font-semibold text-[#0a5b91] hover:underline"
                >
                  +63 917 000 0000
                </a>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#475569]">Email</span>
                <a
                  href="mailto:care@eternacare.ph"
                  className="font-semibold text-[#0a5b91] hover:underline"
                >
                  care@eternacare.ph
                </a>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#475569]">Assigned Director</span>
                <span className="font-semibold text-[#062f58]">
                  A. Villaruel (sample)
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              className="mt-5 inline-flex h-[42px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#062f58] font-sans text-[14px] font-semibold text-white transition-colors hover:bg-[#0a5b91]"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
