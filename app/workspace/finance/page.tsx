import type { Metadata } from "next";
import { FinanceDashboard } from "@/components/workspace/FinanceDashboard";

export const metadata: Metadata = {
  title: "Accountant & Cashier (ACT-03) — EternaCare",
};

export default function FinancePage() {
  return <FinanceDashboard />;
}
