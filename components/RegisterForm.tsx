"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import {
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import { getFirebaseClientAuth } from "@/lib/firebase/client";

function computePasswordStrength(pw: string): {
  score: number;
  label: string;
} {
  if (!pw) {
    return { score: 0, label: "Enter at least 8 characters" };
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
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [addressBarangay, setAddressBarangay] = useState("Brgy. Menzi");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [consent, setConsent] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const strength = useMemo(
    () => computePasswordStrength(password),
    [password]
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!firstName.trim() || !lastName.trim() || !email.trim() || !mobile.trim()) {
      setNotice({
        type: "error",
        text: "Please enter your first name, last name, email address, and mobile number.",
      });
      return;
    }

    if (mobile.replace(/\D/g, "").length < 7) {
      setNotice({
        type: "error",
        text: "Mobile number must contain at least 7 digits.",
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

    setSubmitting(true);
    setNotice(null);

    try {
      const fullName = `${firstName.trim()} ${lastName.trim()}`;
      const trimmedEmail = email.trim();
      const auth = getFirebaseClientAuth();

      let idToken: string;
      try {
        const credential = await createUserWithEmailAndPassword(
          auth,
          trimmedEmail,
          password
        );
        await updateProfile(credential.user, { displayName: fullName }).catch(
          () => undefined
        );
        idToken = await credential.user.getIdToken();
      } catch (fbErr) {
        const code = (fbErr as { code?: string })?.code || "";
        if (code === "auth/email-already-in-use") {
          setNotice({
            type: "error",
            text: "An account with this email address is already registered. Please sign in instead.",
          });
        } else if (code === "auth/weak-password") {
          setNotice({
            type: "error",
            text: "Password is too weak. Please use at least 8 characters.",
          });
        } else if (code === "auth/invalid-email") {
          setNotice({
            type: "error",
            text: "Please enter a valid email address.",
          });
        } else if (code === "auth/operation-not-allowed") {
          setNotice({
            type: "error",
            text: "Email/Password sign-in is not enabled yet in Firebase Console → Authentication → Sign-in method.",
          });
        } else {
          setNotice({
            type: "error",
            text: "Unable to create Firebase Auth account. Please try again.",
          });
        }
        setSubmitting(false);
        return;
      }

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idToken,
          fullName,
          email: trimmedEmail,
          mobileNo: mobile.trim(),
          addressBarangay: addressBarangay.trim() || "Brgy. Menzi",
          cityMunicipality: "Mati City, Davao Oriental",
          dpaConsent: consent,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        redirectTo?: string;
      };

      if (!res.ok || !data.ok) {
        await signOut(auth).catch(() => undefined);
        setNotice({
          type: "error",
          text: data.error || "Unable to complete registration.",
        });
        setSubmitting(false);
        return;
      }

      setNotice({
        type: "success",
        text: "Family Portal account registered. Redirecting to your sanctuary dashboard...",
      });
      router.push(data.redirectTo || "/portal");
      router.refresh();
    } catch {
      setNotice({
        type: "error",
        text: "Unable to connect to EternaCare registration server.",
      });
      setSubmitting(false);
    }
  }

  return (
    <div className="flex w-full max-w-[468px] flex-col">
      <h1 className="font-serif text-[34px] font-semibold leading-[1.18] tracking-[-0.015em] text-[#062f58]">
        Create your Family account
      </h1>

      <p className="mt-[8px] font-sans text-[14.5px] leading-[1.55] text-[#475569]">
        Register for ACT-01 Bereaved Family &amp; Pre-Need Portal access.
        Internal staff accounts are provisioned by System Administration (ACT-05).
      </p>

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

        {/* Barangay in Mati City */}
        <div className="flex flex-col gap-[6px]">
          <label
            htmlFor="register-barangay"
            className="font-sans text-[13.5px] font-semibold text-[#062f58]"
          >
            Barangay / Address in Mati City
          </label>
          <input
            id="register-barangay"
            name="addressBarangay"
            type="text"
            value={addressBarangay}
            onChange={(e) => setAddressBarangay(e.target.value)}
            placeholder="Brgy. Menzi, Mati City"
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
              placeholder="family@example.com"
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
              {showPassword ? "Hide" : "Show"}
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
          <p className="font-sans text-[12.5px] font-medium text-[#0a5b91]">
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
            ✓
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
                ? "border border-[#309a62]/45 bg-[#309a62]/10 text-[#062f58]"
                : "border border-[#062f58]/40 bg-[#a0dbf3]/25 font-medium text-[#062f58]"
            }`}
          >
            {notice.text}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="mt-1 inline-flex h-[48px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#062f58] px-6 font-sans text-[15px] font-semibold text-white shadow-[0_8px_20px_rgba(6,47,88,0.18)] transition-colors hover:bg-[#0a5b91] disabled:cursor-wait disabled:opacity-70"
        >
          {submitting ? "Creating EternaCare Account..." : "Create EternaCare Account"}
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
