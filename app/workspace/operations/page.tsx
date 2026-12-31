import type { Metadata } from "next";
import { OperationsDashboard } from "@/components/workspace/OperationsDashboard";

export const metadata: Metadata = {
  title: "Funeral Operations (ACT-02) — EternaCare",
};

export default function OperationsPage() {
  return <OperationsDashboard />;
}
