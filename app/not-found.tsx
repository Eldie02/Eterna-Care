import Image from "next/image";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-white via-[#a0dbf3]/15 to-white px-6 py-16 text-center">
      <div className="flex size-[68px] items-center justify-center rounded-[18px] bg-[#062f58] p-3 shadow-[0_14px_34px_rgba(6,47,88,0.18)]">
        <Image
          src="/images/eternacare-logo.svg"
          alt="EternaCare logo"
          width={175}
          height={150}
          unoptimized
          className="h-full w-auto object-contain"
        />
      </div>

      <p className="mt-6 rounded-full border border-[#74d0ea] bg-[#a0dbf3]/25 px-3.5 py-1 font-mono text-[12px] font-semibold text-[#0a5b91]">
        404 · PAGE NOT FOUND
      </p>

      <h1 className="mt-4 font-serif text-[34px] font-semibold leading-tight text-[#062f58] sm:text-[42px]">
        We couldn&apos;t locate that sanctuary page
      </h1>

      <p className="mt-3 max-w-[480px] font-sans text-[15px] leading-[1.6] text-[#475569]">
        The EternaCare link you followed may have moved or requires role-specific
        sign-in for MCC Funeral Corporation — Mati City.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex h-[44px] items-center justify-center rounded-[10px] bg-[#062f58] px-6 font-sans text-[14.5px] font-semibold text-white transition-colors hover:bg-[#0a5b91]"
        >
          Return to EternaCare Home
        </Link>
        <Link
          href="/login"
          className="inline-flex h-[44px] items-center justify-center rounded-[10px] border border-[#0a5b91]/35 bg-white px-6 font-sans text-[14.5px] font-semibold text-[#062f58] transition-colors hover:border-[#0a5b91] hover:bg-[#a0dbf3]/20"
        >
          Sign In to Portal
        </Link>
      </div>
    </main>
  );
}
