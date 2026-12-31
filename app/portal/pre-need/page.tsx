import type { Metadata } from "next";
import { PreNeedClient } from "@/components/portal/PreNeedClient";

export const metadata: Metadata = {
  title: "My Pre-Need Plan — EternaCare Family Portal",
  description:
    "View your 36-Month Heritage Advance Plan contract record, installment payment schedule, and official receipts.",
};

export default function PreNeedPage() {
  return <PreNeedClient />;
}
