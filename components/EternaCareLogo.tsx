import Image from "next/image";
import Link from "next/link";

interface EternaCareLogoProps {
  variant?: "light" | "dark";
  className?: string;
}

export function EternaCareLogo({
  variant = "light",
  className = "",
}: EternaCareLogoProps) {
  const isLight = variant === "light";

  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-[12px] shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#74d0ea] ${className}`}
      aria-label="EternaCare — Care Beyond a Lifetime"
    >
      <span
        className={`inline-flex shrink-0 items-center justify-center ${isLight
          ? "h-[40px] w-[46px]"
          : "size-[44px] rounded-[10px] bg-white p-[6px] shadow-[0_2px_10px_rgba(0,0,0,0.18)]"
          }`}
      >
        <Image
          src="/images/eternacare-logo.svg"
          alt="EternaCare logo"
          width={175}
          height={150}
          unoptimized
          className="h-full w-full object-contain"
          priority
        />
      </span>
      <span className="flex flex-col gap-[1px] leading-tight whitespace-nowrap">
        <span
          className={`font-serif text-[20px] font-semibold leading-tight tracking-[-0.01em] ${isLight ? "text-[#062f58]" : "text-white"
            }`}
        >
          EternaCare
        </span>
        <span
          className={`font-sans text-[11px] font-normal leading-tight ${isLight ? "text-[#475569]" : "text-[#a0dbf3]"
            }`}
        >
          Care Beyond a Lifetime
        </span>
      </span>
    </Link>
  );
}
