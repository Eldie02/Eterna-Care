import type { Metadata } from "next";
import Link from "next/link";
import { AuthBrandPanel, AuthCanvasBackdrop } from "@/components/AuthBrandPanel";
import { LoginForm } from "@/components/LoginForm";

export const metadata: Metadata = {
  title: "Log in — EternaCare",
  description:
    "Sign in to EternaCare Staff Operations or Family Portal to coordinate chapel schedules, verify P.D. 856 permits, and view arrangement records.",
};

const LOGIN_HIGHLIGHTS = [
  "Real-time chapel & casket reservation locks",
  "PayMongo HMAC-verified payments & Xero ledger sync",
  "Role-based security aligned with R.A. 10173",
] as const;

export default function LoginPage() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-white lg:flex-row">
      <AuthBrandPanel
        backgroundImage="/images/gallery-chapel.png"
        backgroundAlt="Sunlit minimalist funeral home chapel sanctuary"
        eyebrow="All Gateways Operational"
        eyebrowDot
        headline="Quiet clarity for every shift and every family."
        description="Sign in to coordinate chapel schedules, verify P.D. 856 permits, issue 80mm receipts, or view your loved one’s arrangement timeline."
        highlights={LOGIN_HIGHLIGHTS}
        footerTitle="MATI CITY BRANCH · LIVE"
        footerBadge="UTC+8"
        footerBody="PayMongo v2 · Semaphore SMS v4 · SendGrid v3 · Xero v2.0 connected."
      />

      <main className="relative flex flex-1 flex-col justify-between overflow-hidden px-6 py-8 sm:px-12 lg:px-[72px] lg:py-[48px]">
        <AuthCanvasBackdrop />

        {/* Top utility bar */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="font-sans text-[13.5px] font-medium text-[#062f58]/80 transition-colors hover:text-[#062f58]"
          >
            ← Back to home
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#74d0ea]/80 bg-white/75 px-[13px] py-[4px] font-sans text-[12px] font-semibold text-[#062f58] backdrop-blur-xs">
            <span
              aria-hidden="true"
              className="size-[7px] rounded-full bg-[#309a62]"
            />
            24/7 Mati Desk
          </span>
        </div>

        {/* Center open form directly on the gradient & watermark canvas (no card modal) */}
        <div className="relative z-10 my-10 flex w-full items-center justify-center lg:my-0">
          <LoginForm />
        </div>

        {/* Bottom trust bar */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-[#0a5b91]/15 pt-[18px] font-sans text-[12.5px] text-[#475569]">
          <span>Protected under R.A. 10173 Data Privacy Act</span>
          <span className="font-medium text-[#0a5b91]">
            TLS 1.3 Encrypted Session
          </span>
        </div>
      </main>
    </div>
  );
}
