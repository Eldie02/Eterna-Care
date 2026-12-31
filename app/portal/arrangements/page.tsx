import type { Metadata } from "next";
import { ArrangementsClient } from "@/components/portal/ArrangementsClient";

export const metadata: Metadata = {
  title: "My Arrangement Tracker — EternaCare Family Portal",
  description:
    "Track live funeral service milestones, chapel schedule, P.D. 856 compliance documents, and SMS/email updates.",
};

export default function ArrangementsPage() {
  return <ArrangementsClient />;
}
