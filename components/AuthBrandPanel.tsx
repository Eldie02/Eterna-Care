import Image from "next/image";
import { EternaCareLogo } from "./EternaCareLogo";

interface AuthBrandPanelProps {
  backgroundImage: string;
  backgroundAlt: string;
  eyebrow: string;
  eyebrowDot?: boolean;
  headline: string;
  description: string;
  highlights: readonly string[];
  footerTitle: string;
  footerBadge: string;
  footerBadgeTone?: "sky" | "green";
  footerBody: string;
}

export function AuthBrandPanel({
  backgroundImage,
  backgroundAlt,
  eyebrow,
  eyebrowDot = false,
  headline,
  description,
  highlights,
  footerTitle,
  footerBadge,
  footerBadgeTone = "sky",
  footerBody,
}: AuthBrandPanelProps) {
  return (
    <aside className="relative flex w-full shrink-0 flex-col justify-between overflow-hidden bg-[#062f58] px-7 py-10 sm:px-12 lg:min-h-screen lg:w-[620px] lg:px-[56px] lg:py-[48px]">
      {/* Background editorial photograph with clean Deep Navy brand scrim */}
      <Image
        src={backgroundImage}
        alt={backgroundAlt}
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 620px"
        className="pointer-events-none object-cover opacity-40"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#062f58]/76 via-[#062f58]/88 to-[#062f58]/96"
      />

      {/* Top brand lockup */}
      <div className="relative z-10">
        <EternaCareLogo variant="dark" />
      </div>

      {/* Center editorial copy */}
      <div className="relative z-10 my-10 flex max-w-[490px] flex-col items-start gap-[20px] lg:my-0">
        <div className="inline-flex items-center gap-[8px] rounded-full border border-[#74d0ea]/40 bg-white/10 px-[14px] py-[5px] backdrop-blur-xs">
          {eyebrowDot && (
            <span
              className="inline-block size-[7px] rounded-full bg-[#309a62]"
              aria-hidden="true"
            />
          )}
          <span className="font-sans text-[12.5px] font-medium text-[#a0dbf3]">
            {eyebrow}
          </span>
        </div>

        <h2 className="font-serif text-[32px] font-semibold leading-[1.18] tracking-[-0.015em] text-white sm:text-[40px]">
          {headline}
        </h2>

        <p className="font-sans text-[15px] font-normal leading-[1.65] text-[#a0dbf3]">
          {description}
        </p>

        <ul className="mt-1 flex w-full flex-col gap-[13px]">
          {highlights.map((item) => (
            <li key={item} className="flex items-center gap-[12px]">
              <span
                aria-hidden="true"
                className="inline-flex size-[24px] shrink-0 items-center justify-center rounded-full border border-[#309a62]/60 bg-[#309a62]/20 text-[#74d0ea]"
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </span>
              <span className="font-sans text-[14.5px] font-medium leading-[1.45] text-white">
                {item}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Bottom status / privacy card */}
      <div className="relative z-10 w-full rounded-[14px] border border-[#74d0ea]/30 bg-white/[0.08] px-[20px] py-[18px] backdrop-blur-sm">
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <span className="font-sans text-[11px] font-semibold tracking-[0.08em] text-[#74d0ea]">
            {footerTitle}
          </span>
          <span
            className={`rounded-full px-[10px] py-[2px] font-sans text-[11px] font-semibold ${
              footerBadgeTone === "green"
                ? "bg-[#309a62]/25 text-[#a0dbf3] ring-1 ring-[#309a62]/55"
                : "bg-white/10 text-[#a0dbf3]"
            }`}
          >
            {footerBadge}
          </span>
        </div>
        <p className="font-sans text-[13px] font-normal leading-[1.55] text-white/90">
          {footerBody}
        </p>
      </div>
    </aside>
  );
}

/**
 * Luminous brand-gradient background + monumental transparent EternaCare logo watermark
 * exclusively for the right-hand open form canvas on /login and /register.
 */
export function AuthCanvasBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Multi-stop atmospheric brand gradient across the white panel */}
      <div className="absolute inset-0 bg-[linear-gradient(142deg,#FFFFFF_0%,rgba(255,255,255,0.96)_24%,rgba(160,219,243,0.34)_64%,rgba(116,208,234,0.42)_100%)]" />

      {/* Sculpted radial brand light blooms (Sky Blue, Ocean Blue, Healthcare Green) */}
      <div className="absolute -top-32 right-[-90px] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(116,208,234,0.44)_0%,rgba(160,219,243,0.18)_48%,transparent_72%)] blur-3xl" />
      <div className="absolute -bottom-36 -left-24 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(48,154,98,0.15)_0%,rgba(160,219,243,0.22)_46%,transparent_74%)] blur-3xl" />
      <div className="absolute right-[8%] bottom-[8%] h-[360px] w-[360px] rounded-full bg-[radial-gradient(circle,rgba(10,91,145,0.14)_0%,transparent_70%)] blur-3xl" />

      {/* Oversized Transparent EternaCare Logo Watermark bleeding off the bottom-right corner */}
      <div className="absolute -right-[150px] -bottom-[130px] sm:-right-[185px] sm:-bottom-[165px]">
        <div className="relative h-[680px] w-[794px] sm:h-[860px] sm:w-[1004px]">
          <Image
            src="/images/eternacare-logo.svg"
            alt=""
            fill
            unoptimized
            priority
            sizes="1004px"
            className="object-contain opacity-[0.10]"
          />
        </div>
      </div>
    </div>
  );
}
