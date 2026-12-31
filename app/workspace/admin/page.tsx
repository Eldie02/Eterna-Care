import type { Metadata } from "next";
import { AdminDashboard } from "@/components/workspace/AdminDashboard";

export const metadata: Metadata = {
  title: "GM & System Admin (ACT-04) — EternaCare",
};

export default function AdminPage() {
  return <AdminDashboard />;
}
