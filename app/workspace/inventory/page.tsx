import type { Metadata } from "next";
import { InventoryProcurementDashboard } from "@/components/workspace/InventoryProcurementDashboard";

export const metadata: Metadata = {
  title: "Inventory & Procurement (ACT-04) — EternaCare",
};

export default function InventoryPage() {
  return <InventoryProcurementDashboard />;
}
