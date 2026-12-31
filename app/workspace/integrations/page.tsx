import type { Metadata } from "next";
import { IntegrationsDashboard } from "@/components/workspace/IntegrationsDashboard";

export const metadata: Metadata = {
  title: "Partners & Cloud Gateways (ACT-05) — EternaCare",
};

export default function IntegrationsPage() {
  return <IntegrationsDashboard />;
}
