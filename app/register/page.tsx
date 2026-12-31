import type { Metadata } from "next";
import Link from "next/link";
import { AuthBrandPanel, AuthCanvasBackdrop } from "@/components/AuthBrandPanel";
import { RegisterForm } from "@/components/RegisterForm";

export const metadata: Metadata = {
  title: "Create your account — EternaCare",
  description:
    "Set up your EternaCare funeral home workspace or family portal account with R.A. 10173 privacy safeguards.",
};

const REGISTER_HIGHLIGHTS = [
  "Pre-configured chapel, permit & casket workflows",
  "R.A. 9829 pre-need schedules & automated T-5 reminders",
  "Instant GCash, QR Ph, Maya & 80mm thermal receipts",
] as const;

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-white lg:flex-row">
      <AuthBrandPanel
        backgroundImage="/images/gallery-flowers.png"
        backgroundAlt="White lilies and memorial floral arrangement"
        eyebrow="Dignified Digital Operations"
        headline="Set up your sanctuary of care in minutes."
        description="Whether onboarding a funeral home branch or creating a private family account to track an arrangement or pre-need plan, EternaCare keeps every detail transparent."
        highlights={REGISTER_HIGHLIGHTS}
        footerTitle="PRIVACY COMMITMENT"
        footerBadge="R.A. 10173"
        footerBadgeTone="green"
        footerBody="Family records, deceased certificates, and payment receipts are encrypted and strictly role-scoped."
      />

      <main className="relative flex flex-1 flex-col justify-between overflow-hidden px-6 py-8 sm:px-12 lg:px-[72px] lg:py-[44px]">
        <AuthCanvasBackdrop />

        {/* Top utility bar */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="font-sans text-[13.5px] font-medium text-[#062f58]/80 transition-colors hover:text-[#062f58]"
          >
            ← Back to home
          </Link>
          <p className="font-sans text-[13.5px] text-[#475569]">
            Already registered?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#0a5b91] hover:text-[#062f58] hover:underline"
            >
              Log in
            </Link>
          </p>
        </div>

        {/* Center open form directly on the gradient & watermark canvas (no card modal) */}
        <div className="relative z-10 my-8 flex w-full items-center justify-center lg:my-0">
          <RegisterForm />
        </div>

        {/* Bottom trust bar */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-[#0a5b91]/15 pt-[18px] font-sans text-[12.5px] text-[#475569]">
          <span>Zero setup fees · Cancel anytime</span>
          <span className="font-medium text-[#0a5b91]">
            24/7 Mati Support Desk
          </span>
        </div>
      </main>
    </div>
  );
}
