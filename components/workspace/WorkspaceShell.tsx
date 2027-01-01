"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { signOut } from "firebase/auth";
import {
  getFirebaseClientAuth,
  isFirebaseClientConfigured,
} from "@/lib/firebase/client";
import type { ActorCode, UserRecord } from "@/types/domain";

interface RoleNavItem {
  actorCode: ActorCode;
  title: string;
  subtitle: string;
  href: string;
}

const ROLE_NAV_ITEMS: readonly RoleNavItem[] = [
  {
    actorCode: "ACT-02",
    title: "Funeral Operations",
    subtitle: "Cases, Inquiries & Pre-Need",
    href: "/workspace/operations",
  },
  {
    actorCode: "ACT-03",
    title: "Finance & Cashier",
    subtitle: "POS, 80mm Receipts & Reports",
    href: "/workspace/finance",
  },
  {
    actorCode: "ACT-04",
    title: "Inventory & Procurement",
    subtitle: "Stock, Suppliers & POs",
    href: "/workspace/inventory",
  },
  {
    actorCode: "ACT-05",
    title: "Admin & Governance",
    subtitle: "Users, RBAC & Audit Logs",
    href: "/workspace/admin",
  },
  {
    actorCode: "ACT-05",
    title: "Integrations & Outbox",
    subtitle: "Notifications & Webhooks",
    href: "/workspace/integrations",
  },
];

function RoleIcon({ href }: { href: string }) {
  if (href.includes("operations")) {
    return (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <rect width="18" height="18" x="3" y="4" rx="2" />
        <path d="M16 2v4M8 2v4M3 10h18m-12 6 2 2 4-4" />
      </svg>
    );
  }
  if (href.includes("finance")) {
    return (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
        <path d="M8 7h8M8 11h8M8 15h5" />
      </svg>
    );
  }
  if (href.includes("inventory")) {
    return (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="m7.5 4.27 9 5.15M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
        <path d="m3.3 7 8.7 5 8.7-5M12 22V12" />
      </svg>
    );
  }
  if (href.includes("admin")) {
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
      <path d="M10 6h4a2 2 0 0 1 2 2v6M14 18h-4a2 2 0 0 1-2-2v-6" />
    </svg>
  );
}

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState<UserRecord | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { user?: UserRecord } | null) => {
        if (active && data?.user) setUser(data.user);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [pathname]);

  const currentRole =
    ROLE_NAV_ITEMS.find((item) => pathname.startsWith(item.href)) ??
    ROLE_NAV_ITEMS[0];

  const visibleNavItems = user
    ? user.actorCode === "ACT-05"
      ? ROLE_NAV_ITEMS
      : ROLE_NAV_ITEMS.filter((item) => item.actorCode === user.actorCode)
    : ROLE_NAV_ITEMS;

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    if (isFirebaseClientConfigured()) {
      await signOut(getFirebaseClientAuth()).catch(() => undefined);
    }
    router.push("/login");
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#062f58] text-white">
      <div>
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
            ✕
          </button>
        </div>

        <div className="px-3.5 pt-5 pb-3">
          <p className="px-2.5 font-sans text-[10.5px] font-semibold tracking-[0.09em] text-[#74d0ea]">
            INTERNAL WORKSPACES
          </p>

          <nav aria-label="EternaCare role dashboards" className="mt-2.5 flex flex-col gap-1.5">
            {visibleNavItems.map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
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
                    <RoleIcon href={item.href} />
                  </span>
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="truncate font-sans text-[13px] font-semibold text-white">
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

          {(!user || user.actorCode === "ACT-05") && (
            <>
              <p className="mt-6 px-2.5 font-sans text-[10.5px] font-semibold tracking-[0.09em] text-[#74d0ea]">
                EXTERNAL CLIENT PORTAL
              </p>
              <div className="mt-2">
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
            </>
          )}
        </div>
      </div>

      <div className="border-t border-[#0a5b91]/60 p-4">
        <div className="rounded-[12px] border border-[#74d0ea]/25 bg-[#0a5b91]/30 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-sans text-[11px] font-semibold text-[#a0dbf3]">
              <span className="inline-block size-[7px] rounded-full bg-[#309a62]" />
              Menzi, Mati City
            </span>
            <span className="font-mono text-[10px] text-[#74d0ea]">Supabase</span>
          </div>
          <p className="mt-1 font-sans text-[11px] leading-[1.45] text-[#a0dbf3]/85">
            R.A. 10173 Server RBAC Active
          </p>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 px-1 font-sans text-[12px]">
          <Link href="/" className="text-[#a0dbf3] hover:text-white hover:underline">
            ← Landing Page
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="cursor-pointer font-semibold text-[#74d0ea] hover:text-white"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-[#a0dbf3]/14 text-[#0f172a]">
      <aside className="no-print sticky top-0 hidden h-screen w-[296px] shrink-0 border-r border-[#0a5b91]/30 lg:block">
        {sidebarContent}
      </aside>

      {sidebarOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex bg-[#062f58]/55 backdrop-blur-xs lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSidebarOpen(false);
          }}
        >
          <aside className="h-full w-[280px] shadow-2xl">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-[74px] items-center justify-between gap-4 border-b border-[#a0dbf3]/80 bg-white/95 px-5 backdrop-blur-md md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open role navigation menu"
              className="inline-flex size-[38px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[#a0dbf3] bg-white text-[#062f58] hover:bg-[#a0dbf3]/20 lg:hidden"
            >
              ☰
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#062f58] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#74d0ea]">
                  {user?.actorCode || currentRole.actorCode}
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
              <span aria-hidden="true" className="inline-block size-[7px] rounded-full bg-[#309a62]" />
              Supabase + Firebase Auth
            </span>
            <div className="hidden border-l border-[#a0dbf3]/70 pl-3 text-right leading-tight sm:block">
              <p className="font-sans text-[13px] font-semibold text-[#062f58]">
                {user?.fullName || "Authenticated Staff"}
              </p>
              <p className="font-sans text-[11.5px] text-[#475569]">
                {user?.roleName || currentRole.title}
              </p>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1320px] flex-1 px-5 py-6 md:px-8 md:py-7">
          {children}
        </main>
      </div>
    </div>
  );
}
