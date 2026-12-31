import type { Metadata } from "next";
import Link from "next/link";
import { PortalNavbar } from "@/components/portal/PortalNavbar";

export const metadata: Metadata = {
  title: "Family Portal — EternaCare | MCC Funeral Corporation",
  description:
    "Browse funeral packages, reserve memorial catalog items, track arrangements, manage R.A. 9829 pre-need records, and settle payments online.",
};

export default function PortalLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-[#a0dbf3]/14 text-[#0f172a]">
      <PortalNavbar />
      <div className="flex flex-1 flex-col">{children}</div>
      <footer className="mt-auto border-t border-[#a0dbf3]/50 bg-white py-5">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-6 font-sans text-[12.5px] text-[#475569] md:px-10">
          <span>
            © 2026 EternaCare · MCC Funeral Corporation, Menzi, Mati City, Davao
            Oriental
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/" className="text-[#0a5b91] hover:underline">
              Public Website
            </Link>
            <Link
              href="/workspace/operations"
              className="font-medium text-[#0a5b91] hover:underline"
            >
              Staff Console
            </Link>
            <Link href="/portal/packages" className="hover:text-[#062f58]">
              Funeral Packages
            </Link>
            <Link href="/portal/catalog" className="hover:text-[#062f58]">
              Catalog
            </Link>
            <Link href="/portal/arrangements" className="hover:text-[#062f58]">
              Arrangement Tracker
            </Link>
            <Link href="/portal/pre-need" className="hover:text-[#062f58]">
              Pre-Need Plan
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
