import { NextResponse } from "next/server";

export class ValidationError extends Error {
  public readonly code: string;
  public readonly status: number;

  constructor(message: string, code = "ERR_VALIDATION", status = 400) {
    super(message);
    this.name = "ValidationError";
    this.code = code;
    this.status = status;
  }
}

export function requireString(
  value: unknown,
  fieldLabel: string,
  maxLen = 255
): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new ValidationError(`${fieldLabel} is required.`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLen) {
    throw new ValidationError(
      `${fieldLabel} must not exceed ${maxLen} characters.`
    );
  }
  return trimmed;
}

export function optionalString(
  value: unknown,
  maxLen = 500
): string | null {
  if (value === undefined || value === null) return null;
  const s = String(value).trim();
  if (!s) return null;
  return s.slice(0, maxLen);
}

export function requireEmail(value: unknown, fieldLabel = "Email"): string {
  const email = requireString(value, fieldLabel, 160).toLowerCase();
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!re.test(email)) {
    throw new ValidationError(`Please enter a valid ${fieldLabel.toLowerCase()}.`);
  }
  return email;
}

export function requirePhone(
  value: unknown,
  fieldLabel = "Mobile number"
): string {
  const phone = requireString(value, fieldLabel, 32);
  if (phone.replace(/\D/g, "").length < 7) {
    throw new ValidationError(`${fieldLabel} must contain at least 7 digits.`);
  }
  return phone;
}

export function requirePositiveNumber(
  value: unknown,
  fieldLabel: string
): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) {
    throw new ValidationError(`${fieldLabel} must be a positive number.`);
  }
  return Number(n.toFixed(2));
}

export function requireNonNegativeNumber(
  value: unknown,
  fieldLabel: string
): number {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n) || n < 0) {
    throw new ValidationError(`${fieldLabel} cannot be negative.`);
  }
  return Number(n.toFixed(2));
}

export function requirePositiveInt(
  value: unknown,
  fieldLabel: string
): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) {
    throw new ValidationError(`${fieldLabel} must be a positive whole number.`);
  }
  return n;
}

export function requireEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fieldLabel: string
): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    throw new ValidationError(
      `Invalid ${fieldLabel}. Allowed values: ${allowed.join(", ")}.`
    );
  }
  return value as T;
}

export function requireIsoDate(value: unknown, fieldLabel: string): string {
  const s = requireString(value, fieldLabel, 32);
  if (!/^\d{4}-\d{2}-\d{2}/.test(s)) {
    throw new ValidationError(`${fieldLabel} must be formatted as YYYY-MM-DD.`);
  }
  return s.slice(0, 10);
}

export function handleApiError(err: unknown): NextResponse {
  const digest = (err as { digest?: string })?.digest;
  if (digest?.startsWith("NEXT_") || digest === "HANGING_PROMISE_REJECTION") {
    throw err;
  }
  if (err instanceof ValidationError) {
    return NextResponse.json(
      { ok: false, code: err.code, error: err.message },
      { status: err.status }
    );
  }

  const typed = err as { code?: string; message?: string };
  if (typed?.code === "ERR_FIREBASE_ADMIN_NOT_CONFIGURED") {
    return NextResponse.json(
      {
        ok: false,
        code: "ERR_FIREBASE_ADMIN_NOT_CONFIGURED",
        error:
          typed.message ||
          "Firebase Admin credentials are not configured on the server.",
      },
      { status: 503 }
    );
  }
  if (typed?.code === "ERR_DUP_CONTRACT_REF") {
    return NextResponse.json(
      {
        ok: false,
        code: "ERR_DUP_CONTRACT_REF",
        error:
          typed.message ||
          "Duplicate Pre-Need contract reference rejected by unique constraint.",
      },
      { status: 409 }
    );
  }

  if (
    typed?.code === "ERR_DUPLICATE_PAYMENT" ||
    typed?.code === "ER_DUP_ENTRY" ||
    typed?.code === "23505"
  ) {
    return NextResponse.json(
      {
        ok: false,
        code: typed.code === "ERR_DUPLICATE_PAYMENT" ? "ERR_DUPLICATE_PAYMENT" : "ERR_DUPLICATE_RECORD",
        error:
          typed.message?.includes("ERR_DUPLICATE_PAYMENT")
            ? typed.message
            : "Duplicate record rejected to preserve data integrity.",
      },
      { status: 409 }
    );
  }

  if (typed?.message?.startsWith("ERR_REASON_REQUIRED")) {
    return NextResponse.json(
      { ok: false, code: "ERR_REASON_REQUIRED", error: typed.message },
      { status: 400 }
    );
  }

  console.error("[EternaCare API Error]", err);
  const safeMessage =
    typed?.message && !typed.message.toLowerCase().includes("access denied for user")
      ? typed.message
      : "An unexpected server error occurred while processing the request.";

  return NextResponse.json(
    { ok: false, code: "ERR_SERVER", error: safeMessage },
    { status: 500 }
  );
}
