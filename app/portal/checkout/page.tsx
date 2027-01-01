import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutClient } from "@/components/portal/CheckoutClient";

export const metadata: Metadata = {
  title: "Secure Online Checkout — EternaCare Family Portal",
  description:
    "Settle your EternaCare pre-need installment or service balance via simulated PayMongo checkout backed by Supabase.",
};

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1160px] flex-1 px-6 py-[36px] md:px-10">
          <div className="h-[360px] animate-pulse rounded-[18px] bg-[#a0dbf3]/20" />
        </main>
      }
    >
      <CheckoutClient />
    </Suspense>
  );
}
