import type { Metadata } from "next";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";

export const metadata: Metadata = {
  title: "Staff & Operations Console — EternaCare | MCC Funeral Corporation",
  description:
    "Role-based workspaces for Funeral Operations Staff (ACT-02), Accountant / Cashier (ACT-03), General Manager / System Admin (ACT-04), and External Partners & Cloud Gateways (ACT-05).",
};

export default function WorkspaceLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <WorkspaceShell>{children}</WorkspaceShell>;
}
