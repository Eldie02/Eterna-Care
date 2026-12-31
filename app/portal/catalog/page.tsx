import type { Metadata } from "next";
import { MemorialCatalogClient } from "@/components/portal/MemorialCatalogClient";

export const metadata: Metadata = {
  title: "Memorial Catalog — EternaCare Family Portal",
  description:
    "Browse caskets, marble and ceramic urns, and granite memorial markers with real-time Mati City stock availability.",
};

export default function MemorialCatalogPage() {
  return <MemorialCatalogClient />;
}
