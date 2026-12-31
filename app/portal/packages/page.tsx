import type { Metadata } from "next";
import { PackagesClient } from "@/components/portal/PackagesClient";

export const metadata: Metadata = {
  title: "Funeral Packages — EternaCare Family Portal",
  description:
    "Compare Standard Dignity, Heritage Memorial, and Memorial Executive funeral service packages with transparent PHP pricing and add-on estimator.",
};

export default function FuneralPackagesPage() {
  return <PackagesClient />;
}
