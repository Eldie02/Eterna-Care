import type { Metadata } from "next";
import { CheckoutClient } from "@/components/portal/CheckoutClient";

export const metadata: Metadata = {
  title: "Secure Online Checkout — EternaCare Family Portal",
  description:
    "Settle your EternaCare pre-need installment or service balance securely via PayMongo (GCash, QR Ph, Maya, or Card).",
};

export default function CheckoutPage() {
  return <CheckoutClient />;
}
