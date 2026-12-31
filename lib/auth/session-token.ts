import type { ActorCode } from "@/types/domain";

export interface SessionTokenPayload {
  sid: string;
  uid: number;
  act: ActorCode;
  exp: number; // Unix epoch seconds
}

function getSecretBytes(): Uint8Array {
  const secret =
    process.env.AUTH_SESSION_SECRET ||
    "eternacare-dev-hmac-secret-change-in-production-2026-mcc-mati";
  return new TextEncoder().encode(secret);
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(b64url: string): Uint8Array {
  const padded =
    b64url.replace(/-/g, "+").replace(/_/g, "/") +
    "===".slice((b64url.length + 3) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function importHmacKey(): Promise<CryptoKey> {
  const keyBytes = getSecretBytes();
  const keyBuffer = keyBytes.buffer.slice(
    keyBytes.byteOffset,
    keyBytes.byteOffset + keyBytes.byteLength
  ) as ArrayBuffer;
  return crypto.subtle.importKey(
    "raw",
    keyBuffer,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signSessionToken(
  payload: SessionTokenPayload
): Promise<string> {
  const jsonBytes = new TextEncoder().encode(JSON.stringify(payload));
  const encodedPayload = toBase64Url(jsonBytes);
  const key = await importHmacKey();
  const msgBytes = new TextEncoder().encode(encodedPayload);
  const msgBuffer = msgBytes.buffer.slice(
    msgBytes.byteOffset,
    msgBytes.byteOffset + msgBytes.byteLength
  ) as ArrayBuffer;
  const sigBuffer = await crypto.subtle.sign("HMAC", key, msgBuffer);
  const encodedSig = toBase64Url(new Uint8Array(sigBuffer));
  return `${encodedPayload}.${encodedSig}`;
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<SessionTokenPayload | null> {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encodedPayload, encodedSig] = parts;
  if (!encodedPayload || !encodedSig) return null;

  try {
    const key = await importHmacKey();
    const sigBytes = fromBase64Url(encodedSig);
    const sigBuffer = sigBytes.buffer.slice(
      sigBytes.byteOffset,
      sigBytes.byteOffset + sigBytes.byteLength
    ) as ArrayBuffer;
    const msgBytes = new TextEncoder().encode(encodedPayload);
    const msgBuffer = msgBytes.buffer.slice(
      msgBytes.byteOffset,
      msgBytes.byteOffset + msgBytes.byteLength
    ) as ArrayBuffer;

    const valid = await crypto.subtle.verify("HMAC", key, sigBuffer, msgBuffer);
    if (!valid) return null;

    const payloadJson = new TextDecoder().decode(fromBase64Url(encodedPayload));
    const parsed = JSON.parse(payloadJson) as SessionTokenPayload;
    if (
      !parsed ||
      typeof parsed.sid !== "string" ||
      typeof parsed.uid !== "number" ||
      typeof parsed.act !== "string" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (parsed.exp <= nowSec) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function getAuthCookieName(): string {
  return process.env.AUTH_COOKIE_NAME || "ec_session";
}

export function getDefaultHomeForActor(actorCode: ActorCode): string {
  switch (actorCode) {
    case "ACT-01":
      return "/portal";
    case "ACT-02":
      return "/workspace/operations";
    case "ACT-03":
      return "/workspace/finance";
    case "ACT-04":
      return "/workspace/inventory";
    case "ACT-05":
      return "/workspace/admin";
    default:
      return "/";
  }
}
