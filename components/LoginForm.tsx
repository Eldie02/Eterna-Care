"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import {
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { getFirebaseClientAuth } from "@/lib/firebase/client";

type PortalRole = "staff" | "family";

const STAFF_WORKSPACES = [
  {
    code: "ACT-02",
    label: "ACT-02 — Funeral Operations (CSR & Funeral Director)",
    href: "/workspace/operations",
    demoEmail: "director@mccfuneral.ph",
  },
  {
    code: "ACT-03",
    label: "ACT-03 — Finance & Cashier (POS, Receipts & Reports)",
    href: "/workspace/finance",
    demoEmail: "cashier@mccfuneral.ph",
  },
  {
    code: "ACT-04",
    label: "ACT-04 — Inventory & Procurement (Stock, Suppliers & POs)",
    href: "/workspace/inventory",
    demoEmail: "inventory@mccfuneral.ph",
  },
  {
    code: "ACT-05",
    label: "ACT-05 — Admin & Integrations Console (RBAC, Audit & Gateways)",
    href: "/workspace/admin",
    demoEmail: "gm@mccfuneral.ph",
  },
] as const;

export function LoginForm() {
  const router = useRouter();
  const [role, setRole] = useState<PortalRole>("staff");
  const [staffHref, setStaffHref] = useState<string>(STAFF_WORKSPACES[0].href);
  const [email, setEmail] = useState("director@mccfuneral.ph");
  const [password, setPassword] = useState("EternaCare@2026");
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "info" | "error";
    text: string;
  } | null>(null);

  const selectedStaff =
    STAFF_WORKSPACES.find((w) => w.href === staffHref) ?? STAFF_WORKSPACES[0];

  function applyQuickDemoRole(nextRole: PortalRole, targetHref?: string) {
    setRole(nextRole);
    setNotice(null);
    setPassword("EternaCare@2026");
    if (nextRole === "family") {
      setEmail("maria.santos@example.com");
      return;
    }
    const ws =
      STAFF_WORKSPACES.find((w) => w.href === targetHref) ?? STAFF_WORKSPACES[0];
    setStaffHref(ws.href);
    setEmail(ws.demoEmail);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setNotice({
        type: "error",
        text: "Please enter both your email address and password to continue.",
      });
      return;
    }

    setSubmitting(true);
    setNotice(null);

    try {
      const trimmedEmail = email.trim();
      const auth = getFirebaseClientAuth();

      let idToken: string | null = null;
      try {
        const credential = await signInWithEmailAndPassword(
          auth,
          trimmedEmail,
          password
        );
        idToken = await credential.user.getIdToken();
      } catch (fbErr) {
        const code = (fbErr as { code?: string })?.code || "";
        if (code === "auth/user-disabled") {
          setNotice({
            type: "error",
            text: "This EternaCare account has been deactivated by an administrator.",
          });
          setSubmitting(false);
          return;
        }
        if (code === "auth/operation-not-allowed") {
          setNotice({
            type: "error",
            text: "Email/Password sign-in is not enabled yet in Firebase Console → Authentication → Sign-in method.",
          });
          setSubmitting(false);
          return;
        }
        if (code === "auth/too-many-requests") {
          setNotice({
            type: "error",
            text: "Too many sign-in attempts. Please wait a few minutes before trying again.",
          });
          setSubmitting(false);
          return;
        }

        // Report failed credential attempt to server so rate limits & audit logs remain active
        const failRes = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: trimmedEmail, clientAuthFailed: true }),
        });
        const failData = (await failRes.json().catch(() => ({}))) as {
          error?: string;
        };
        setNotice({
          type: "error",
          text:
            failData.error || "Invalid email address or password.",
        });
        setSubmitting(false);
        return;
      }

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken, email: trimmedEmail }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        redirectTo?: string;
      };

      if (!res.ok || !data.ok) {
        await signOut(auth).catch(() => undefined);
        setNotice({
          type: "error",
          text: data.error || "Sign-in failed. Please check your credentials.",
        });
        setSubmitting(false);
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const nextParam = params.get("next");
      const destination = nextParam || data.redirectTo || "/portal";
      router.push(destination);
      router.refresh();
    } catch {
      setNotice({
        type: "error",
        text: "Unable to connect to EternaCare authentication services. Verify Firebase and Supabase configuration.",
      });
      setSubmitting(false);
    }
  }

  async function handleForgotPassword() {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setNotice({
        type: "error",
        text: "Enter your registered email address first, then click Forgot password? to receive a reset link.",
      });
      return;
    }

    setSubmitting(true);
    setNotice(null);
    try {
      await sendPasswordResetEmail(getFirebaseClientAuth(), trimmedEmail);
      setNotice({
        type: "success",
        text: `Password reset email sent to ${trimmedEmail}. Check your inbox (and spam folder) to set a new password.`,
      });
    } catch (fbErr) {
      const code = (fbErr as { code?: string })?.code || "";
      if (code === "auth/invalid-email") {
        setNotice({
          type: "error",
          text: "Please enter a valid email address.",
        });
      } else if (code === "auth/too-many-requests") {
        setNotice({
          type: "error",
          text: "Too many password reset requests. Please wait before trying again.",
        });
      } else {
        setNotice({
          type: "error",
          text: "Unable to send password reset email. Verify Email/Password auth is enabled in Firebase Console.",
        });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex w-full max-w-[468px] flex-col">
      <h1 className="font-serif text-[34px] font-semibold leading-[1.18] tracking-[-0.015em] text-[#062f58]">
        Welcome back
      </h1>

      <p className="mt-[8px] font-sans text-[14.5px] leading-[1.55] text-[#475569]">
        {role === "staff"
          ? "Access chapels, P.D. 856 compliance, receipts, inventory, and integrations (ACT-02 to ACT-05)."
          : "Track your loved one’s viewing schedule, P.D. 856 status, and pre-need receipts (ACT-01)."}
      </p>

      {/* Segmented Role Toggle — clean solid pill */}
      <div
        role="tablist"
        aria-label="Portal access type"
        className="mt-[22px] grid grid-cols-2 rounded-[12px] border border-[#a0dbf3]/90 bg-white/65 p-[5px] backdrop-blur-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={role === "staff"}
          onClick={() => applyQuickDemoRole("staff", staffHref)}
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
          onClick={() => applyQuickDemoRole("family")}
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
        className="mt-[20px] flex flex-col gap-[15px]"
      >
        {/* Staff Workspace Role Selector (ACT-02 to ACT-05) */}
        {role === "staff" && (
          <div className="flex flex-col gap-[6px]">
            <label
              htmlFor="login-staff-role"
              className="font-sans text-[13.5px] font-semibold text-[#062f58]"
            >
              Staff workspace role (auto-fills seeded demo account)
            </label>
            <select
              id="login-staff-role"
              value={staffHref}
              onChange={(e) => applyQuickDemoRole("staff", e.target.value)}
              className="h-[46px] w-full rounded-[10px] border border-[#0a5b91]/25 bg-white/95 px-[14px] font-sans text-[13.5px] font-medium text-[#062f58] shadow-[0_1px_2px_rgba(6,47,88,0.04)] transition-all focus:border-[#0a5b91] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#74d0ea]/45"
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
                ? selectedStaff.demoEmail
                : "maria.santos@example.com"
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
            Keep me signed in via encrypted HttpOnly session ({role === "family" ? "24h" : "12h"})
          </span>
        </label>

        {notice && (
          <div
            role="status"
            className={`rounded-[10px] px-[14px] py-[11px] font-sans text-[13.5px] leading-[1.5] ${
              notice.type === "success"
                ? "border border-[#309a62]/45 bg-[#309a62]/10 text-[#062f58]"
                : notice.type === "error"
                  ? "border border-[#062f58]/40 bg-[#a0dbf3]/25 font-medium text-[#062f58]"
                  : "border border-[#74d0ea] bg-white/90 text-[#062f58]"
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* Primary Solid CTA */}
        <button
          type="submit"
          disabled={submitting}
          className="mt-1 inline-flex h-[48px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#062f58] px-6 font-sans text-[15px] font-semibold text-white shadow-[0_8px_20px_rgba(6,47,88,0.18)] transition-colors hover:bg-[#0a5b91] disabled:cursor-wait disabled:opacity-70"
        >
          {submitting ? "Verifying Firebase Session..." : "Sign in to EternaCare"}
        </button>

        {/* Quick Demo Credential Strip */}
        <div className="rounded-[12px] border border-[#a0dbf3]/80 bg-white/85 p-3 font-sans text-[12px] text-[#475569]">
          <p className="font-semibold text-[#062f58]">
            Quick Defense Accounts (Password: <code className="font-mono text-[#0a5b91]">EternaCare@2026</code>)
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => applyQuickDemoRole("family")}
              className="cursor-pointer rounded-md border border-[#a0dbf3] bg-[#a0dbf3]/20 px-2 py-1 font-semibold text-[#062f58] hover:bg-[#a0dbf3]/40"
            >
              ACT-01 Family
            </button>
            {STAFF_WORKSPACES.map((ws) => (
              <button
                key={ws.code}
                type="button"
                onClick={() => applyQuickDemoRole("staff", ws.href)}
                className="cursor-pointer rounded-md border border-[#a0dbf3] bg-white px-2 py-1 font-semibold text-[#0a5b91] hover:bg-[#a0dbf3]/25"
              >
                {ws.code}
              </button>
            ))}
          </div>
        </div>
      </form>

      <p className="mt-[20px] text-center font-sans text-[13.5px] text-[#475569]">
        New to EternaCare?{" "}
        <Link
          href="/register"
          className="font-semibold text-[#0a5b91] transition-colors hover:text-[#062f58] hover:underline"
        >
          Create a Family Portal account
        </Link>
      </p>
    </div>
  );
}
