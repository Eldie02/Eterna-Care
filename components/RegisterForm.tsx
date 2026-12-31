"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";

type AccountType = "staff" | "family";

function computePasswordStrength(pw: string): {
  score: number;
  label: string;
} {
  if (!pw) {
    return { score: 4, label: "Strong credentials ready" };
  }
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score += 1;

  if (score <= 1) return { score: 1, label: "Weak — use at least 8 characters" };
  if (score === 2) return { score: 2, label: "Fair — add numbers or uppercase" };
  if (score === 3) return { score: 3, label: "Good — nearly strong" };
  return { score: 4, label: "Strong credentials ready" };
}

export function RegisterForm() {
  const [accountType, setAccountType] = useState<AccountType>("staff");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [branchName, setBranchName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [consent, setConsent] = useState(true);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const strength = useMemo(
    () => computePasswordStrength(password),
    [password]
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!firstName.trim() || !lastName.trim() || !email.trim() || !mobile.trim()) {
      setNotice({
        type: "error",
        text: "Please enter your name, email address, and mobile number.",
      });
      return;
    }

    if (accountType === "staff" && !branchName.trim()) {
      setNotice({
        type: "error",
        text: "Please enter your funeral home or branch name.",
      });
      return;
    }

    if (password.length < 8) {
      setNotice({
        type: "error",
        text: "Please create a password with at least 8 characters.",
      });
      return;
    }

    if (!consent) {
      setNotice({
        type: "error",
        text: "Please confirm your R.A. 10173 Data Privacy Act consent to continue.",
      });
      return;
    }

    setNotice({
      type: "success",
      text: `Static preview ready: ${
        accountType === "staff" ? "Funeral Home Staff" : "Family Member"
      } registration validated for ${firstName.trim()} ${lastName.trim()} (${email.trim()}).`,
    });
  }

  return (
    <div className="flex w-full max-w-[468px] flex-col">
      <h1 className="font-serif text-[34px] font-semibold leading-[1.18] tracking-[-0.015em] text-[#062f58]">
        Create your account
      </h1>

      <p className="mt-[8px] font-sans text-[14.5px] leading-[1.55] text-[#475569]">
        Select Funeral Home Staff or Bereaved Family portal access.
      </p>

      {/* Segmented Toggle — clean solid pill */}
      <div
        role="tablist"
        aria-label="Account role selection"
        className="mt-[22px] grid grid-cols-2 rounded-[12px] border border-[#a0dbf3]/90 bg-white/65 p-[5px] backdrop-blur-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={accountType === "staff"}
          onClick={() => {
            setAccountType("staff");
            setNotice(null);
          }}
          className={`h-[37px] cursor-pointer rounded-[8px] font-sans text-[13.5px] font-semibold transition-all ${
            accountType === "staff"
              ? "bg-[#062f58] text-white shadow-[0_2px_8px_rgba(6,47,88,0.16)]"
              : "text-[#062f58]/75 hover:text-[#062f58]"
          }`}
        >
          Funeral Home / Staff
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={accountType === "family"}
          onClick={() => {
            setAccountType("family");
            setNotice(null);
          }}
          className={`h-[37px] cursor-pointer rounded-[8px] font-sans text-[13.5px] font-semibold transition-all ${
            accountType === "family"
              ? "bg-[#062f58] text-white shadow-[0_2px_8px_rgba(6,47,88,0.16)]"
              : "text-[#062f58]/75 hover:text-[#062f58]"
          }`}
        >
          Family Member
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-[20px] flex flex-col gap-[14px]"
      >
        {/* First + Last Name */}
        <div className="grid grid-cols-1 gap-[14px] sm:grid-cols-2">
          <div className="flex flex-col gap-[6px]">
            <label
              htmlFor="register-first-name"
              className="font-sans text-[13.5px] font-semibold text-[#062f58]"
            >
              First name
            </label>
            <input
              id="register-first-name"
              name="firstName"
              type="text"
              autoComplete="given-name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Maria"
              className="h-[46px] w-full rounded-[10px] border border-[#0a5b91]/25 bg-white/95 px-[15px] font-sans text-[14.5px] text-[#062f58] placeholder:text-[#64748b] shadow-[0_1px_2px_rgba(6,47,88,0.04)] transition-all focus:border-[#0a5b91] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#74d0ea]/45"
            />
          </div>
          <div className="flex flex-col gap-[6px]">
            <label
              htmlFor="register-last-name"
              className="font-sans text-[13.5px] font-semibold text-[#062f58]"
            >
              Last name
            </label>
            <input
              id="register-last-name"
              name="lastName"
              type="text"
              autoComplete="family-name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Santos"
              className="h-[46px] w-full rounded-[10px] border border-[#0a5b91]/25 bg-white/95 px-[15px] font-sans text-[14.5px] text-[#062f58] placeholder:text-[#64748b] shadow-[0_1px_2px_rgba(6,47,88,0.04)] transition-all focus:border-[#0a5b91] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#74d0ea]/45"
            />
          </div>
        </div>

        {/* Branch / Reference */}
        <div className="flex flex-col gap-[6px]">
          <label
            htmlFor="register-branch"
            className="font-sans text-[13.5px] font-semibold text-[#062f58]"
          >
            {accountType === "staff"
              ? "Funeral home / branch name"
              : "Funeral home branch or case reference (optional)"}
          </label>
          <input
            id="register-branch"
            name="branchName"
            type="text"
            value={branchName}
            onChange={(e) => setBranchName(e.target.value)}
            placeholder={
              accountType === "staff"
                ? "MCC Funeral Corporation — Mati City"
                : "MCC Funeral Corporation — Mati City or Case EC-260128"
            }
            className="h-[46px] w-full rounded-[10px] border border-[#0a5b91]/25 bg-white/95 px-[15px] font-sans text-[14.5px] text-[#062f58] placeholder:text-[#64748b] shadow-[0_1px_2px_rgba(6,47,88,0.04)] transition-all focus:border-[#0a5b91] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#74d0ea]/45"
          />
        </div>

        {/* Email + Mobile */}
        <div className="grid grid-cols-1 gap-[14px] sm:grid-cols-2">
          <div className="flex flex-col gap-[6px]">
            <label
              htmlFor="register-email"
              className="font-sans text-[13.5px] font-semibold text-[#062f58]"
            >
              Email address
            </label>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={
                accountType === "staff"
                  ? "director@mccfuneral.ph"
                  : "family@example.com"
              }
              className="h-[46px] w-full rounded-[10px] border border-[#0a5b91]/25 bg-white/95 px-[15px] font-sans text-[14.5px] text-[#062f58] placeholder:text-[#64748b] shadow-[0_1px_2px_rgba(6,47,88,0.04)] transition-all focus:border-[#0a5b91] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#74d0ea]/45"
            />
          </div>
          <div className="flex flex-col gap-[6px]">
            <label
              htmlFor="register-mobile"
              className="font-sans text-[13.5px] font-semibold text-[#062f58]"
            >
              Mobile number (SMS)
            </label>
            <input
              id="register-mobile"
              name="mobile"
              type="tel"
              autoComplete="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="+63 917 555 0142"
              className="h-[46px] w-full rounded-[10px] border border-[#0a5b91]/25 bg-white/95 px-[15px] font-sans text-[14.5px] text-[#062f58] placeholder:text-[#64748b] shadow-[0_1px_2px_rgba(6,47,88,0.04)] transition-all focus:border-[#0a5b91] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#74d0ea]/45"
            />
          </div>
        </div>

        {/* Password + 4-segment strength meter */}
        <div className="flex flex-col gap-[6px]">
          <label
            htmlFor="register-password"
            className="font-sans text-[13.5px] font-semibold text-[#062f58]"
          >
            Create password
          </label>
          <div className="relative">
            <input
              id="register-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="h-[46px] w-full rounded-[10px] border border-[#0a5b91]/25 bg-white/95 pr-[46px] pl-[15px] font-sans text-[14.5px] text-[#062f58] placeholder:text-[#64748b] shadow-[0_1px_2px_rgba(6,47,88,0.04)] transition-all focus:border-[#0a5b91] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#74d0ea]/45"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute top-1/2 right-2.5 inline-flex size-[32px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-[8px] text-[#0a5b91] transition-colors hover:bg-[#a0dbf3]/30 hover:text-[#062f58]"
            >
              {showPassword ? (
                <svg
                  aria-hidden="true"
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                  <line x1="2" x2="22" y1="2" y2="22" />
                </svg>
              ) : (
                <svg
                  aria-hidden="true"
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>

          <div
            className="mt-[6px] grid grid-cols-4 gap-[6px]"
            aria-hidden="true"
          >
            {[1, 2, 3, 4].map((segment) => {
              const filled = segment <= strength.score;
              return (
                <div
                  key={segment}
                  className={`h-[4px] rounded-full transition-colors ${
                    filled
                      ? strength.score >= 3
                        ? "bg-[#309a62]"
                        : "bg-[#0a5b91]"
                      : "bg-[#a0dbf3]/60"
                  }`}
                />
              );
            })}
          </div>
          <p className="font-sans text-[12.5px] font-medium text-[#309a62]">
            {strength.label}
          </p>
        </div>

        {/* R.A. 10173 Privacy consent */}
        <label className="mt-1 flex cursor-pointer items-start gap-[10px] select-none">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="sr-only"
          />
          <span
            aria-hidden="true"
            className={`mt-0.5 inline-flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors ${
              consent
                ? "border-[#062f58] bg-[#062f58] text-white"
                : "border-[#94a3b8] bg-white text-transparent"
            }`}
          >
            <svg
              width="11"
              height="11"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </span>
          <span className="font-sans text-[13px] leading-[1.5] text-[#475569]">
            I agree to EternaCare’s Terms of Service and consent to data
            processing under the{" "}
            <span className="font-semibold text-[#062f58]">
              R.A. 10173 Data Privacy Act
            </span>
            .
          </span>
        </label>

        {notice && (
          <div
            role="status"
            className={`rounded-[10px] px-[14px] py-[11px] font-sans text-[13.5px] leading-[1.5] ${
              notice.type === "success"
                ? "border border-[#309a62]/45 bg-white/90 text-[#062f58]"
                : "border border-red-300 bg-red-50 text-red-800"
            }`}
          >
            <p>{notice.text}</p>
            {notice.type === "success" && accountType === "family" && (
              <Link
                href="/portal"
                className="mt-2 inline-block font-semibold text-[#0a5b91] hover:text-[#062f58] hover:underline"
              >
                Continue to Family Portal
              </Link>
            )}
          </div>
        )}

        {/* Primary Solid CTA (no gradient) */}
        <button
          type="submit"
          className="mt-1 inline-flex h-[48px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#062f58] px-6 font-sans text-[15px] font-semibold text-white shadow-[0_8px_20px_rgba(6,47,88,0.18)] transition-colors hover:bg-[#0a5b91] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0a5b91]"
        >
          Create EternaCare account
        </button>
      </form>

      <p className="mt-[20px] text-center font-sans text-[13.5px] text-[#475569]">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-[#0a5b91] transition-colors hover:text-[#062f58] hover:underline"
        >
          Sign in instead
        </Link>
      </p>
    </div>
  );
}
