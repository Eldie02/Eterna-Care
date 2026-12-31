"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EternaCareLogo } from "./EternaCareLogo";

const NAV_SECTIONS = [
  { id: "hero", label: "Overview", href: "#hero" },
  { id: "why-eternacare", label: "Why EternaCare", href: "#why-eternacare" },
  { id: "platform", label: "Platform", href: "#platform" },
  { id: "how-it-works", label: "How It Works", href: "#how-it-works" },
  { id: "faqs", label: "FAQs", href: "#faqs" },
] as const;

type SectionId = (typeof NAV_SECTIONS)[number]["id"];

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionId>("hero");

  useEffect(() => {
    let rafId = 0;

    function updateActiveSection() {
      const scrollY = window.scrollY;
      const viewportMid = scrollY + 180;

      // If near the very bottom of the page, highlight the last tracked section
      const nearBottom =
        window.innerHeight + scrollY >=
        document.documentElement.scrollHeight - 80;
      if (nearBottom) {
        setActiveSection("faqs");
        return;
      }

      let current: SectionId = "hero";
      for (const sec of NAV_SECTIONS) {
        const el = document.getElementById(sec.id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top + scrollY;
        if (viewportMid >= top) {
          current = sec.id;
        }
      }
      setActiveSection(current);
    }

    function onScroll() {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateActiveSection);
    }

    updateActiveSection();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#a0dbf3]/60 bg-white/95 backdrop-blur-md">
      <nav
        className="mx-auto flex h-[80px] w-full max-w-[1440px] items-center justify-between gap-4 px-6 md:px-12 xl:px-[96px]"
        aria-label="Primary navigation"
      >
        <EternaCareLogo variant="light" />

        {/* Desktop center navigation with active scroll-spy highlight */}
        <div className="hidden items-center gap-[6px] lg:flex">
          {NAV_SECTIONS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={() => setActiveSection(item.id)}
                aria-current={isActive ? "location" : undefined}
                className={`relative flex flex-col items-center rounded-[10px] px-[14px] py-[8px] font-sans text-[14px] transition-colors ${
                  isActive
                    ? "bg-[#a0dbf3]/25 font-semibold text-[#062f58]"
                    : "font-medium text-[#475569] hover:bg-[#a0dbf3]/12 hover:text-[#062f58]"
                }`}
              >
                <span>{item.label}</span>
                <span
                  aria-hidden="true"
                  className={`absolute bottom-[3px] h-[2.5px] w-[24px] rounded-full bg-[#0a5b91] transition-all duration-200 ${
                    isActive ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"
                  }`}
                />
              </a>
            );
          })}
        </div>

        {/* Desktop right actions */}
        <div className="hidden items-center gap-[8px] md:flex">
          <Link
            href="/workspace/operations"
            className="inline-flex h-[38px] items-center justify-center whitespace-nowrap rounded-[10px] border border-[#0a5b91]/30 bg-white px-[13px] font-sans text-[13.5px] font-semibold text-[#0a5b91] transition-colors hover:border-[#0a5b91] hover:bg-[#a0dbf3]/18"
          >
            Staff Console
          </Link>
          <Link
            href="/portal"
            className="inline-flex h-[38px] items-center justify-center whitespace-nowrap rounded-[10px] border border-[#74d0ea]/80 bg-[#a0dbf3]/20 px-[13px] font-sans text-[13.5px] font-semibold text-[#062f58] transition-colors hover:border-[#0a5b91] hover:bg-[#a0dbf3]/35"
          >
            Family Portal
          </Link>
          <Link
            href="/login"
            className="inline-flex h-[38px] items-center justify-center whitespace-nowrap rounded-[10px] border border-[#062f58]/20 bg-white px-[15px] font-sans text-[14px] font-medium text-[#062f58] transition-colors hover:border-[#0a5b91] hover:text-[#0a5b91]"
          >
            Log in
          </Link>
          <Link
            href="/register"
            className="inline-flex h-[38px] items-center justify-center whitespace-nowrap rounded-[10px] bg-[#062f58] px-[15px] font-sans text-[14px] font-semibold text-white transition-colors hover:bg-[#0a5b91]"
          >
            Get started
          </Link>
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="inline-flex cursor-pointer items-center justify-center rounded-[10px] border border-[#a0dbf3] bg-white px-3.5 py-2 font-sans text-sm font-medium text-[#062f58] md:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          aria-label="Toggle navigation menu"
        >
          {menuOpen ? "Close" : "Menu"}
        </button>
      </nav>

      {menuOpen && (
        <div
          id="mobile-nav"
          className="border-t border-[#a0dbf3]/50 bg-white px-6 pb-6 pt-4 md:hidden"
        >
          <div className="flex flex-col gap-2">
            {NAV_SECTIONS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  aria-current={isActive ? "location" : undefined}
                  onClick={() => {
                    setActiveSection(item.id);
                    setMenuOpen(false);
                  }}
                  className={`flex items-center justify-between rounded-[10px] px-3.5 py-2.5 font-sans text-[15px] transition-colors ${
                    isActive
                      ? "bg-[#a0dbf3]/25 font-semibold text-[#062f58]"
                      : "font-medium text-[#475569] hover:bg-[#a0dbf3]/12 hover:text-[#062f58]"
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="inline-block size-[7px] rounded-full bg-[#0a5b91]" />
                  )}
                </a>
              );
            })}
            <div className="mt-2 flex flex-col gap-2.5 border-t border-[#a0dbf3]/40 pt-4">
              <Link
                href="/workspace/operations"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-[42px] w-full items-center justify-center rounded-[10px] border border-[#0a5b91]/35 bg-white font-sans text-[14.5px] font-semibold text-[#0a5b91]"
              >
                Staff &amp; Ops Console (ACT-02–05)
              </Link>
              <Link
                href="/portal"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-[42px] w-full items-center justify-center rounded-[10px] border border-[#74d0ea] bg-[#a0dbf3]/20 font-sans text-[14.5px] font-semibold text-[#062f58]"
              >
                Explore Family Portal
              </Link>
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-[42px] w-full items-center justify-center rounded-[10px] border border-[#062f58]/25 font-sans text-[14.5px] font-medium text-[#062f58]"
              >
                Log in
              </Link>
              <Link
                href="/register"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-[42px] w-full items-center justify-center rounded-[10px] bg-[#062f58] font-sans text-[14.5px] font-semibold text-white"
              >
                Get started
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
