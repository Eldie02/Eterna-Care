"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode, useState } from "react";
import type { ActorCode } from "@/lib/workspace-data";

interface RoleNavItem {
  actorCode: ActorCode;
  title: string;
  subtitle: string;
  href: string;
  personaName: string;
  personaRole: string;
}

const ROLE_NAV_ITEMS: readonly RoleNavItem[] = [
  {
    actorCode: "ACT-02",
    title: "Funeral Operations",
    subtitle: "CSR, Director & Inventory",
    href: "/workspace/operations",
    personaName: "Arturo Villaruel",
    personaRole: "Funeral Director · Menzi Branch",
  },
  {
    actorCode: "ACT-03",
    title: "Accountant & Cashier",
    subtitle: "POS, Receipts & Xero",
    href: "/workspace/finance",
    personaName: "Rosario Mendoza",
    personaRole: "Cashier / Accountant",
  },
  {
    actorCode: "ACT-04",
    title: "GM & System Admin",
    subtitle: "KPIs, POs, RBAC & Audit",
    href: "/workspace/admin",
    personaName: "Clarissa Lim",
    personaRole: "General Manager · SysAdmin",
  },
  {
    actorCode: "ACT-05",
    title: "Partners & Gateways",
    subtitle: "Suppliers & Cloud APIs",
    href: "/workspace/integrations",
    personaName: "Integration Monitor",
    personaRole: "External APIs & Supplier Portal",
  },
];

function RoleIcon({ code }: { code: ActorCode }) {
  if (code === "ACT-02") {
    return (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <rect width="18" height="18" x="3" y="4" rx="2" />
        <path d="M16 2v4" />
        <path d="M8 2v4" />
        <path d="M3 10h18" />
        <path d="m9 16 2 2 4-4" />
      </svg>
    );
  }
  if (code === "ACT-03") {
    return (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
        <path d="M8 7h8" />
        <path d="M8 11h8" />
        <path d="M8 15h5" />
      </svg>
    );
  }
  if (code === "ACT-04") {
    return (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect width="8" height="8" x="2" y="2" rx="2" />
      <rect width="8" height="8" x="14" y="14" rx="2" />
      <path d="M10 6h4a2 2 0 0 1 2 2v6" />
      <path d="M14 18h-4a2 2 0 0 1-2-2v-6" />
    </svg>
  );
}

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentRole =
    ROLE_NAV_ITEMS.find((item) => pathname.startsWith(item.href)) ??
    ROLE_NAV_ITEMS[0];

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#062f58] text-white">
      <div>
        {/* Brand Header */}
        <div className="flex h-[74px] items-center justify-between border-b border-[#0a5b91]/60 px-5">
          <Link
            href="/"
            className="inline-flex items-center gap-[10px] rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#74d0ea]"
          >
            <span className="inline-flex size-[40px] shrink-0 items-center justify-center rounded-[10px] bg-white p-[5px] shadow-[0_2px_10px_rgba(0,0,0,0.18)]">
              <Image
                src="/images/eternacare-logo.svg"
                alt="EternaCare logo"
                width={175}
                height={150}
                unoptimized
                className="h-full w-full object-contain"
                priority
              />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="font-serif text-[19px] font-semibold tracking-[-0.01em] text-white">
                EternaCare
              </span>
              <span className="font-sans text-[10.5px] text-[#a0dbf3]">
                Staff &amp; Ops Console
              </span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation sidebar"
            className="inline-flex size-[30px] cursor-pointer items-center justify-center rounded-lg border border-[#74d0ea]/30 text-[#a0dbf3] hover:bg-[#0a5b91] lg:hidden"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        {/* Role Navigation Group */}
        <div className="px-3.5 pt-5 pb-3">
          <p className="px-2.5 font-sans text-[10.5px] font-semibold tracking-[0.09em] text-[#74d0ea]">
            INTERNAL &amp; SYSTEM ROLES
          </p>

          <nav aria-label="EternaCare role dashboards" className="mt-2.5 flex flex-col gap-1.5">
            {ROLE_NAV_ITEMS.map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.actorCode}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setSidebarOpen(false)}
                  className={`group relative flex items-center gap-3 rounded-[12px] px-3 py-2.5 transition-colors ${
                    active
                      ? "bg-[#0a5b91] text-white shadow-[0_6px_18px_rgba(3,18,36,0.28)]"
                      : "text-[#a0dbf3] hover:bg-[#0a5b91]/45 hover:text-white"
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2 bottom-2 left-0 w-[3.5px] rounded-r-full bg-[#74d0ea]"
                    />
                  )}
                  <span
                    className={`inline-flex size-[32px] shrink-0 items-center justify-center rounded-[9px] border ${
                      active
                        ? "border-[#74d0ea]/50 bg-[#062f58]/45 text-[#74d0ea]"
                        : "border-[#0a5b91]/80 bg-[#062f58]/35 text-[#a0dbf3] group-hover:text-white"
                    }`}
                  >
                    <RoleIcon code={item.actorCode} />
                  </span>
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="whitespace-nowrap font-sans text-[13px] font-semibold text-white">
                        {item.title}
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[9.5px] font-semibold ${
                          active
                            ? "bg-[#74d0ea]/25 text-[#74d0ea]"
                            : "bg-white/10 text-[#a0dbf3]"
                        }`}
                      >
                        {item.actorCode}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate font-sans text-[11px] text-[#a0dbf3]/90">
                      {item.subtitle}
                    </p>
                  </div>
                </Link>
              );
            })}
          </nav>

          {/* Family Portal Quick Switch */}
          <p className="mt-6 px-2.5 font-sans text-[10.5px] font-semibold tracking-[0.09em] text-[#74d0ea]">
            EXTERNAL CLIENT PORTAL
          </p>
          <div className="mt-2 flex flex-col gap-1.5">
            <Link
              href="/portal"
              onClick={() => setSidebarOpen(false)}
              className="flex items-center justify-between gap-2 rounded-[12px] border border-[#0a5b91]/70 bg-[#0a5b91]/25 px-3 py-2.5 text-[#a0dbf3] transition-colors hover:border-[#74d0ea]/60 hover:bg-[#0a5b91]/55 hover:text-white"
            >
              <div className="min-w-0">
                <p className="font-sans text-[13px] font-semibold text-white">
                  Family Portal
                </p>
                <p className="font-sans text-[11px] text-[#a0dbf3]">
                  Bereaved Family View
                </p>
              </div>
              <span className="rounded-full bg-[#309a62]/25 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#a0dbf3] ring-1 ring-[#309a62]/60">
                ACT-01
              </span>
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Branch & Session Footer */}
      <div className="border-t border-[#0a5b91]/60 p-4">
        <div className="rounded-[12px] border border-[#74d0ea]/25 bg-[#0a5b91]/30 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-sans text-[11px] font-semibold text-[#a0dbf3]">
              <span className="inline-block size-[7px] rounded-full bg-[#309a62]" />
              Menzi, Mati City
            </span>
            <span className="font-mono text-[10px] text-[#74d0ea]">UTC+8</span>
          </div>
          <p className="mt-1 font-sans text-[11px] leading-[1.45] text-[#a0dbf3]/85">
            R.A. 10173 RBAC Enforced · 5-Actor Prototype
          </p>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 px-1 font-sans text-[12px]">
          <Link href="/" className="text-[#a0dbf3] hover:text-white hover:underline">
            ← Landing Page
          </Link>
          <Link href="/login" className="font-semibold text-[#74d0ea] hover:text-white">
            Sign Out
          </Link>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-[#a0dbf3]/14 text-[#0f172a]">
      {/* Desktop Sticky Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[296px] shrink-0 border-r border-[#0a5b91]/30 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-[#062f58]/55 backdrop-blur-xs lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSidebarOpen(false);
          }}
        >
          <aside className="h-full w-[280px] shadow-2xl">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 flex h-[74px] items-center justify-between gap-4 border-b border-[#a0dbf3]/80 bg-white/95 px-5 backdrop-blur-md md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open role navigation menu"
              className="inline-flex size-[38px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[#a0dbf3] bg-white text-[#062f58] hover:bg-[#a0dbf3]/20 lg:hidden"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" x2="20" y1="6" y2="6" />
                <line x1="4" x2="20" y1="12" y2="12" />
                <line x1="4" x2="20" y1="18" y2="18" />
              </svg>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#062f58] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#74d0ea]">
                  {currentRole.actorCode}
                </span>
                <span className="hidden font-sans text-[12px] font-medium text-[#0a5b91] sm:inline">
                  MCC Funeral Corporation — Mati City
                </span>
              </div>
              <h1 className="truncate font-serif text-[20px] font-semibold leading-tight text-[#062f58] sm:text-[22px]">
                {currentRole.title} Workspace
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-[#309a62]/40 bg-[#309a62]/10 px-3 py-1 font-sans text-[12px] font-semibold text-[#062f58] md:inline-flex">
              <span
                aria-hidden="true"
                className="inline-block size-[7px] rounded-full bg-[#309a62]"
              />
              All Gateways Live
            </span>
            <div className="hidden border-l border-[#a0dbf3]/70 pl-3 text-right leading-tight sm:block">
              <p className="font-sans text-[13px] font-semibold text-[#062f58]">
                {currentRole.personaName}
              </p>
              <p className="font-sans text-[11.5px] text-[#475569]">
                {currentRole.personaRole}
              </p>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-[1320px] flex-1 px-5 py-6 md:px-8 md:py-7">
          {children}
        </main>
      </div>
    </div>
  );
}
