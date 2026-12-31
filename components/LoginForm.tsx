"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

type PortalRole = "staff" | "family";

const STAFF_WORKSPACES = [
  {
    code: "ACT-02",
    label: "ACT-02 — Funeral Operations (CSR, Director & Inventory)",
    href: "/workspace/operations",
    placeholderEmail: "director@mccfuneral.ph",
  },
  {
    code: "ACT-03",
    label: "ACT-03 — Accountant & Cashier (POS, Receipts & Xero)",
    href: "/workspace/finance",
    placeholderEmail: "cashier@mccfuneral.ph",
  },
  {
    code: "ACT-04",
    label: "ACT-04 — General Manager & System Admin (KPIs, POs, RBAC)",
    href: "/workspace/admin",
    placeholderEmail: "gm@mccfuneral.ph",
  },
  {
    code: "ACT-05",
    label: "ACT-05 — External Partners & Cloud Gateways",
    href: "/workspace/integrations",
    placeholderEmail: "integrations@mccfuneral.ph",
  },
] as const;

export function LoginForm() {
  const router = useRouter();
  const [role, setRole] = useState<PortalRole>("staff");
  const [staffHref, setStaffHref] = useState<string>(STAFF_WORKSPACES[0].href);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [notice, setNotice] = useState<{
    type: "success" | "info" | "error";
    text: string;
  } | null>(null);

  const selectedStaff =
    STAFF_WORKSPACES.find((w) => w.href === staffHref) ?? STAFF_WORKSPACES[0];

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setNotice({
        type: "error",
        text: "Please enter both your email address and password to continue.",
      });
      return;
    }

    if (role === "family") {
      router.push("/portal");
      return;
    }

    router.push(selectedStaff.href);
  }

  function handleForgotPassword() {
    setNotice({
      type: "info",
      text: "Password recovery is in static preview mode. Reach the 24/7 Mati Desk at care@eternacare.ph or +63 917 000 0000.",
    });
  }

  return (
    <div className="flex w-full max-w-[468px] flex-col">
      <h1 className="font-serif text-[34px] font-semibold leading-[1.18] tracking-[-0.015em] text-[#062f58]">
        Welcome back
      </h1>

      <p className="mt-[8px] font-sans text-[14.5px] leading-[1.55] text-[#475569]">
        {role === "staff"
          ? "Access chapels, P.D. 856 compliance, receipts, and inventory (ACT-02 / ACT-03 / ACT-04)."
          : "Track your loved one’s viewing schedule, P.D. 856 status, and pre-need receipts (ACT-01)."}
      </p>

      {/* Segmented Role Toggle — clean solid pill */}
      <div
        role="tablist"
        aria-label="Portal access type"
        className="mt-[24px] grid grid-cols-2 rounded-[12px] border border-[#a0dbf3]/90 bg-white/65 p-[5px] backdrop-blur-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={role === "staff"}
          onClick={() => {
            setRole("staff");
            setNotice(null);
          }}
          className={`h-[37px] cursor-pointer rounded-[8px] font-sans text-[13.5px] font-semibold transition-all ${
            role === "staff"
              ? "bg-[#062f58] text-white shadow-[0_2px_8px_rgba(6,47,88,0.16)]"
              : "text-[#062f58]/75 hover:text-[#062f58]"
          }`}
        >
          Staff Operations
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={role === "family"}
          onClick={() => {
            setRole("family");
            setNotice(null);
          }}
          className={`h-[37px] cursor-pointer rounded-[8px] font-sans text-[13.5px] font-semibold transition-all ${
            role === "family"
              ? "bg-[#062f58] text-white shadow-[0_2px_8px_rgba(6,47,88,0.16)]"
              : "text-[#062f58]/75 hover:text-[#062f58]"
          }`}
        >
          Family Portal
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-[22px] flex flex-col gap-[16px]"
      >
        {/* Staff Workspace Role Selector (ACT-02 to ACT-05) */}
        {role === "staff" && (
          <div className="flex flex-col gap-[6px]">
            <label
              htmlFor="login-staff-role"
              className="font-sans text-[13.5px] font-semibold text-[#062f58]"
            >
              Staff workspace role
            </label>
            <select
              id="login-staff-role"
              value={staffHref}
              onChange={(e) => setStaffHref(e.target.value)}
              className="h-[46px] w-full rounded-[10px] border border-[#0a5b91]/25 bg-white/95 px-[14px] font-sans text-[14px] font-medium text-[#062f58] shadow-[0_1px_2px_rgba(6,47,88,0.04)] transition-all focus:border-[#0a5b91] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#74d0ea]/45"
            >
              {STAFF_WORKSPACES.map((w) => (
                <option key={w.code} value={w.href}>
                  {w.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Email */}
        <div className="flex flex-col gap-[7px]">
          <label
            htmlFor="login-email"
            className="font-sans text-[13.5px] font-semibold text-[#062f58]"
          >
            Work or personal email
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={
              role === "staff"
                ? selectedStaff.placeholderEmail
                : "family@example.com"
            }
            className="h-[46px] w-full rounded-[10px] border border-[#0a5b91]/25 bg-white/95 px-[15px] font-sans text-[14.5px] text-[#062f58] placeholder:text-[#64748b] shadow-[0_1px_2px_rgba(6,47,88,0.04)] transition-all focus:border-[#0a5b91] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#74d0ea]/45"
          />
        </div>

        {/* Password */}
        <div className="flex flex-col gap-[7px]">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="login-password"
              className="font-sans text-[13.5px] font-semibold text-[#062f58]"
            >
              Password
            </label>
            <button
              type="button"
              onClick={handleForgotPassword}
              className="cursor-pointer font-sans text-[13px] font-medium text-[#0a5b91] transition-colors hover:text-[#062f58] hover:underline"
            >
              Forgot password?
            </button>
          </div>
          <div className="relative">
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="h-[46px] w-full rounded-[10px] border border-[#0a5b91]/25 bg-white/95 pr-[46px] pl-[15px] font-sans text-[14.5px] text-[#062f58] placeholder:text-[#64748b] shadow-[0_1px_2px_rgba(6,47,88,0.04)] transition-all focus:border-[#0a5b91] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#74d0ea]/45"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute top-1/2 right-2.5 inline-flex size-[32px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-[8px] text-[#0a5b91] transition-colors hover:bg-[#a0dbf3]/30 hover:text-[#062f58]"
            >
              {showPassword ? (
                <svg
                  aria-hidden="true"
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                  <line x1="2" x2="22" y1="2" y2="22" />
                </svg>
              ) : (
                <svg
                  aria-hidden="true"
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Trusted workstation checkbox */}
        <label className="flex cursor-pointer items-center gap-[10px] select-none">
          <input
            type="checkbox"
            checked={keepSignedIn}
            onChange={(e) => setKeepSignedIn(e.target.checked)}
            className="sr-only"
          />
          <span
            aria-hidden="true"
            className={`inline-flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors ${
              keepSignedIn
                ? "border-[#062f58] bg-[#062f58] text-white"
                : "border-[#94a3b8] bg-white text-transparent"
            }`}
          >
            <svg
              width="11"
              height="11"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </span>
          <span className="font-sans text-[13.5px] text-[#475569]">
            Keep me signed in on this trusted workstation for 12 hours
          </span>
        </label>

        {notice && (
          <div
            role="status"
            className={`rounded-[10px] px-[14px] py-[11px] font-sans text-[13.5px] leading-[1.5] ${
              notice.type === "success"
                ? "border border-[#309a62]/45 bg-white/90 text-[#062f58]"
                : notice.type === "error"
                  ? "border border-red-300 bg-red-50 text-red-800"
                  : "border border-[#74d0ea] bg-white/90 text-[#062f58]"
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* Primary Solid CTA (no gradient) */}
        <button
          type="submit"
          className="mt-1 inline-flex h-[48px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#062f58] px-6 font-sans text-[15px] font-semibold text-white shadow-[0_8px_20px_rgba(6,47,88,0.18)] transition-colors hover:bg-[#0a5b91] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0a5b91]"
        >
          Sign in to EternaCare
        </button>

        {/* Secondary Solid-Border Button */}
        <Link
          href={role === "family" ? "/portal" : selectedStaff.href}
          className="inline-flex h-[46px] w-full items-center justify-center rounded-[10px] border border-[#0a5b91]/25 bg-white/85 px-6 font-sans text-[14.5px] font-medium text-[#062f58] transition-colors hover:border-[#0a5b91] hover:bg-white"
        >
          {role === "family"
            ? "Preview Family Portal directly"
            : `Preview ${selectedStaff.code} workspace directly`}
        </Link>
      </form>

      <p className="mt-[24px] text-center font-sans text-[13.5px] text-[#475569]">
        New to EternaCare?{" "}
        <Link
          href="/register"
          className="font-semibold text-[#0a5b91] transition-colors hover:text-[#062f58] hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
