"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { signOut } from "firebase/auth";
import {
  getFirebaseClientAuth,
  isFirebaseClientConfigured,
} from "@/lib/firebase/client";
import { emitDatabaseSync, useDatabaseSync } from "@/lib/utils/client-sync";
import type {
  CustomerRecord,
  NotificationRecord,
  UserRecord,
} from "@/types/domain";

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
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const [user, setUser] = useState<UserRecord | null>(null);
  const [customer, setCustomer] = useState<CustomerRecord | null>(null);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editMobile, setEditMobile] = useState("");
  const [editBarangay, setEditBarangay] = useState("");
  const [profileNotice, setProfileNotice] = useState<string | null>(null);

  const refreshNavbarData = useCallback(async () => {
    try {
      const [meRes, notifRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/notifications", { cache: "no-store" }),
      ]);
      if (meRes.ok) {
        const meJson = (await meRes.json()) as {
          user: UserRecord | null;
          customer: CustomerRecord | null;
        };
        setUser(meJson.user);
        setCustomer(meJson.customer);
      }
      if (notifRes.ok) {
        const nJson = (await notifRes.json()) as {
          notifications: NotificationRecord[];
          unreadCount: number;
        };
        setNotifications(nJson.notifications || []);
        setUnreadCount(nJson.unreadCount || 0);
      }
    } catch {
      // Non-fatal background fetch
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshNavbarData();
  }, [refreshNavbarData, pathname]);

  useDatabaseSync(refreshNavbarData);

  function isLinkActive(item: (typeof PORTAL_LINKS)[number]): boolean {
    if (item.matchExact) return pathname === item.href;
    if (pathname.startsWith(item.href)) return true;
    if ("extraMatches" in item && item.extraMatches) {
      return item.extraMatches.some((p) => pathname.startsWith(p));
    }
    return false;
  }

  function openProfileModal() {
    setProfileNotice(null);
    setEditName(customer?.fullName || user?.fullName || "");
    setEditEmail(customer?.email || user?.email || "");
    setEditMobile(customer?.mobileNo || user?.mobileNo || "");
    setEditBarangay(customer?.addressBarangay || "Brgy. Menzi");
    setProfileOpen(true);
  }

  async function handleSaveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!customer) return;
    setProfileNotice(null);
    const res = await fetch(`/api/customers/${customer.customerId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: editName,
        email: editEmail,
        mobileNo: editMobile,
        addressBarangay: editBarangay,
        cityMunicipality: customer.cityMunicipality || "Mati City, Davao Oriental",
      }),
    });
    const data = (await res.json()) as { ok: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setProfileNotice(data.error || "Failed to update profile.");
      return;
    }
    setProfileNotice("Customer profile updated.");
    emitDatabaseSync("customer");
    await refreshNavbarData();
  }

  async function handleMarkRead(notificationId: number) {
    await fetch(`/api/notifications/${notificationId}/read`, {
      method: "PATCH",
    });
    await refreshNavbarData();
  }

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    if (isFirebaseClientConfigured()) {
      await signOut(getFirebaseClientAuth()).catch(() => undefined);
    }
    router.push("/login");
    router.refresh();
  }

  const displayName = customer?.fullName || user?.fullName || "Family Account";

  return (
    <>
      <header className="no-print sticky top-0 z-40 w-full border-b border-[#a0dbf3]/65 bg-white/95 backdrop-blur-md">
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

          {/* Right Assistance, Notification Bell, Profile & Sign Out */}
          <div className="hidden shrink-0 items-center gap-[10px] md:flex">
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

            {/* Notification Center Bell */}
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label="Open Family Notification Center"
              className="relative inline-flex size-[36px] cursor-pointer items-center justify-center rounded-[10px] border border-[#a0dbf3]/80 bg-white text-[#062f58] transition-colors hover:border-[#0a5b91] hover:bg-[#a0dbf3]/20"
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
              </svg>
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#309a62] px-1 font-mono text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            <div className="flex shrink-0 items-center gap-2 whitespace-nowrap border-l border-[#a0dbf3]/60 pl-[10px]">
              <button
                type="button"
                onClick={openProfileModal}
                className="cursor-pointer font-sans text-[13px] font-semibold text-[#062f58] hover:text-[#0a5b91] hover:underline"
              >
                {displayName}
              </button>
              {user?.actorCode === "ACT-05" && (
                <Link
                  href="/workspace/admin"
                  className="rounded-md border border-[#74d0ea] bg-[#a0dbf3]/25 px-2 py-0.5 font-sans text-[11px] font-semibold text-[#062f58]"
                >
                  Admin Console
                </Link>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="cursor-pointer rounded-md border border-[#a0dbf3]/80 px-2.5 py-1 font-sans text-[11.5px] font-medium text-[#0a5b91] transition-colors hover:border-[#0a5b91] hover:bg-[#a0dbf3]/20"
              >
                Sign out
              </button>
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
                    setNotifOpen(true);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#a0dbf3] px-3 py-1.5 font-sans text-[12px] font-semibold text-[#062f58]"
                >
                  Notifications ({unreadCount})
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="cursor-pointer font-sans text-[13px] font-semibold text-[#0a5b91] hover:underline"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Slide-Over Notification Center Drawer (Module H) */}
      {notifOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#062f58]/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="family-notif-drawer-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setNotifOpen(false);
          }}
        >
          <div className="flex h-full w-full max-w-[420px] flex-col border-l border-[#a0dbf3] bg-white p-6 shadow-[-16px_0_48px_rgba(6,47,88,0.2)]">
            <div className="flex items-center justify-between border-b border-[#a0dbf3]/60 pb-4">
              <div>
                <p className="font-mono text-[11px] font-semibold text-[#0a5b91]">
                  MODULE H · PERSISTENT NOTIFICATION OUTBOX
                </p>
                <h2
                  id="family-notif-drawer-title"
                  className="font-serif text-[22px] font-semibold text-[#062f58]"
                >
                  Family Notification Center
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                aria-label="Close notifications"
                className="cursor-pointer rounded-lg p-1.5 text-[#475569] hover:bg-[#a0dbf3]/20 hover:text-[#062f58]"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto pr-1">
              {notifications.length === 0 ? (
                <div className="rounded-[14px] border border-[#a0dbf3]/70 bg-[#a0dbf3]/12 p-6 text-center font-sans text-[13.5px] text-[#475569]">
                  No notifications recorded for your account yet.
                </div>
              ) : (
                <ul className="flex flex-col gap-3">
                  {notifications.map((n) => (
                    <li
                      key={n.notificationId}
                      className={`rounded-[14px] border p-3.5 transition-colors ${
                        n.isRead
                          ? "border-[#a0dbf3]/60 bg-white"
                          : "border-[#0a5b91]/45 bg-[#a0dbf3]/18"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#062f58] px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                          {n.channel} · {n.deliveryStatus}
                        </span>
                        <span className="font-mono text-[11px] text-[#475569]">
                          {n.createdAt}
                        </span>
                      </div>
                      <p className="mt-2 font-sans text-[14px] font-semibold text-[#062f58]">
                        {n.subject}
                      </p>
                      <p className="mt-1 font-sans text-[12.5px] leading-[1.5] text-[#475569]">
                        {n.messageBody}
                      </p>
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={() => handleMarkRead(n.notificationId)}
                          className="mt-2 cursor-pointer font-sans text-[12px] font-semibold text-[#0a5b91] hover:underline"
                        >
                          Mark as read
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Family Profile Management Modal (Module A) */}
      {profileOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#062f58]/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="family-profile-title"
        >
          <div className="w-full max-w-[440px] rounded-[20px] border border-[#a0dbf3] bg-white p-6 shadow-[0_24px_60px_rgba(6,47,88,0.22)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] font-semibold text-[#0a5b91]">
                  ACT-01 · FAMILY PROFILE
                </p>
                <h2
                  id="family-profile-title"
                  className="mt-1 font-serif text-[22px] font-semibold text-[#062f58]"
                >
                  My Contact &amp; Privacy Record
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="cursor-pointer rounded-lg p-1 text-[#475569] hover:bg-[#a0dbf3]/20"
              >
                ✕
              </button>
            </div>

            {customer ? (
              <form
                onSubmit={handleSaveProfile}
                className="mt-4 flex flex-col gap-3 font-sans text-[13.5px]"
              >
                <div>
                  <label className="font-semibold text-[#062f58]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="mt-1 h-[40px] w-full rounded-[10px] border border-[#94a3b8] px-3 text-[#062f58]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#062f58]">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="mt-1 h-[40px] w-full rounded-[10px] border border-[#94a3b8] px-3 text-[#062f58]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#062f58]">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={editMobile}
                    onChange={(e) => setEditMobile(e.target.value)}
                    className="mt-1 h-[40px] w-full rounded-[10px] border border-[#94a3b8] px-3 text-[#062f58]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#062f58]">
                    Barangay (Mati City)
                  </label>
                  <input
                    type="text"
                    required
                    value={editBarangay}
                    onChange={(e) => setEditBarangay(e.target.value)}
                    className="mt-1 h-[40px] w-full rounded-[10px] border border-[#94a3b8] px-3 text-[#062f58]"
                  />
                </div>

                {profileNotice && (
                  <div className="rounded-[10px] border border-[#309a62]/45 bg-[#309a62]/10 p-2.5 text-[12.5px] text-[#062f58]">
                    {profileNotice}
                  </div>
                )}

                <div className="mt-2 flex gap-2.5">
                  <button
                    type="submit"
                    className="h-[42px] flex-1 cursor-pointer rounded-[10px] bg-[#062f58] font-semibold text-white hover:bg-[#0a5b91]"
                  >
                    Save Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => setProfileOpen(false)}
                    className="h-[42px] cursor-pointer rounded-[10px] border border-[#a0dbf3] px-4 font-semibold text-[#062f58]"
                  >
                    Close
                  </button>
                </div>
              </form>
            ) : (
              <p className="mt-4 font-sans text-[13.5px] text-[#475569]">
                Signed in as {user?.fullName} ({user?.roleName}).
              </p>
            )}
          </div>
        </div>
      )}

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
                <span className="text-[#475569]">Lead Director</span>
                <span className="font-semibold text-[#062f58]">
                  Arturo Villaruel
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
