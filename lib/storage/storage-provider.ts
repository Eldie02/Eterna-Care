import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

export interface ValidatedUploadResult {
  originalFilename: string;
  storedFilename: string;
  mimeType: string;
  sizeBytes: number;
  storageProvider: "local" | "supabase" | "firebase";
}

export interface StorageProvider {
  saveUploadedFile(file: File): Promise<ValidatedUploadResult>;
  readStoredFile(storedFilename: string): Promise<Buffer>;
  deleteStoredFile(storedFilename: string): Promise<void>;
}

const ALLOWED_EXTENSIONS = new Set([".pdf", ".png", ".jpg", ".jpeg"]);
const ALLOWED_MIMES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
]);

function getMaxUploadBytes(): number {
  return Number(process.env.MAX_UPLOAD_BYTES || 5 * 1024 * 1024);
}

function getLocalStorageDir(): string {
  const configured = process.env.LOCAL_STORAGE_DIR || "./storage/uploads";
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), configured);
}

function matchesMagicBytes(buf: Buffer, ext: string): boolean {
  if (buf.length < 4) return false;
  if (ext === ".pdf") {
    // %PDF
    return (
      buf[0] === 0x25 &&
      buf[1] === 0x50 &&
      buf[2] === 0x44 &&
      buf[3] === 0x46
    );
  }
  if (ext === ".png") {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (ext === ".jpg" || ext === ".jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  return false;
}

function sanitizeBaseName(filename: string): string {
  const base = path.basename(filename).replace(/[^a-zA-Z0-9._-]/g, "_");
  return base.slice(0, 120) || "document";
}

async function validateUploadFile(file: File): Promise<{
  safeOriginal: string;
  storedFilename: string;
  canonicalMime: string;
  buffer: Buffer;
}> {
  const maxBytes = getMaxUploadBytes();
  if (!file || file.size <= 0) {
    throw new Error("Uploaded file is empty.");
  }
  if (file.size > maxBytes) {
    throw new Error(
      `File exceeds maximum allowed size of ${(maxBytes / (1024 * 1024)).toFixed(1)} MB.`
    );
  }

  const safeOriginal = sanitizeBaseName(file.name || "agreement.pdf");
  const ext = path.extname(safeOriginal).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new Error(
      "Unsupported file extension. Allowed formats: PDF, PNG, JPG, JPEG."
    );
  }

  const mime = (file.type || "").toLowerCase();
  if (mime && !ALLOWED_MIMES.has(mime)) {
    throw new Error(
      `Unsupported MIME type (${mime}). Allowed formats: PDF, PNG, JPEG.`
    );
  }

  const arrayBuf = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuf);
  if (!matchesMagicBytes(buffer, ext)) {
    throw new Error(
      "Uploaded file header signature does not match its file extension."
    );
  }

  const canonicalMime =
    ext === ".pdf"
      ? "application/pdf"
      : ext === ".png"
        ? "image/png"
        : "image/jpeg";

  const uuid = crypto.randomUUID();
  const storedFilename = `${uuid}-${safeOriginal}`;

  return { safeOriginal, storedFilename, canonicalMime, buffer };
}

export class LocalDiskStorageProvider implements StorageProvider {
  async saveUploadedFile(file: File): Promise<ValidatedUploadResult> {
    const { safeOriginal, storedFilename, canonicalMime, buffer } =
      await validateUploadFile(file);

    const dir = getLocalStorageDir();
    await fs.mkdir(dir, { recursive: true });

    const fullPath = path.join(/*turbopackIgnore: true*/ dir, storedFilename);

    // Ensure resolved path stays strictly inside storage directory
    if (!fullPath.startsWith(dir)) {
      throw new Error("Invalid file storage path.");
    }

    await fs.writeFile(fullPath, buffer);

    return {
      originalFilename: safeOriginal,
      storedFilename,
      mimeType: canonicalMime,
      sizeBytes: buffer.byteLength,
      storageProvider: "local",
    };
  }

  async readStoredFile(storedFilename: string): Promise<Buffer> {
    const dir = getLocalStorageDir();
    const safeName = path.basename(storedFilename);
    const fullPath = path.join(/*turbopackIgnore: true*/ dir, safeName);
    if (!fullPath.startsWith(dir)) {
      throw new Error("Invalid document filename.");
    }
    return fs.readFile(fullPath);
  }

  async deleteStoredFile(storedFilename: string): Promise<void> {
    const dir = getLocalStorageDir();
    const safeName = path.basename(storedFilename);
    const fullPath = path.join(/*turbopackIgnore: true*/ dir, safeName);
    if (!fullPath.startsWith(dir)) return;
    await fs.unlink(fullPath).catch(() => undefined);
  }
}

export class SupabaseStorageProvider implements StorageProvider {
  private getConfig(): { url: string; serviceKey: string; bucket: string } {
    const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    const bucket =
      process.env.SUPABASE_STORAGE_BUCKET?.trim() || "eternacare-documents";

    if (!url || !serviceKey) {
      throw new Error(
        "SUPABASE_URL and server-only SUPABASE_SERVICE_ROLE_KEY are required when STORAGE_PROVIDER=supabase."
      );
    }
    return { url, serviceKey, bucket };
  }

  async saveUploadedFile(file: File): Promise<ValidatedUploadResult> {
    const { safeOriginal, storedFilename, canonicalMime, buffer } =
      await validateUploadFile(file);
    const { url, serviceKey, bucket } = this.getConfig();

    const res = await fetch(
      `${url}/storage/v1/object/${encodeURIComponent(bucket)}/${encodeURIComponent(storedFilename)}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          apikey: serviceKey,
          "Content-Type": canonicalMime,
          "x-upsert": "false",
        },
        body: new Uint8Array(buffer),
      }
    );

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(
        `Supabase Storage upload failed (HTTP ${res.status}): ${detail || res.statusText}`
      );
    }

    return {
      originalFilename: safeOriginal,
      storedFilename,
      mimeType: canonicalMime,
      sizeBytes: buffer.byteLength,
      storageProvider: "supabase",
    };
  }

  async readStoredFile(storedFilename: string): Promise<Buffer> {
    const { url, serviceKey, bucket } = this.getConfig();
    const safeName = path.basename(storedFilename);

    const res = await fetch(
      `${url}/storage/v1/object/${encodeURIComponent(bucket)}/${encodeURIComponent(safeName)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          apikey: serviceKey,
        },
      }
    );

    if (res.ok) {
      return Buffer.from(await res.arrayBuffer());
    }

    // Fallback for seeded demo agreement PDF when bucket was not pre-seeded.
    if (safeName === "IC-PN-2026-8821-Signed-Agreement.pdf") {
      try {
        return await new LocalDiskStorageProvider().readStoredFile(safeName);
      } catch {
        // Fall through to throw original storage error below
      }
    }

    throw new Error(
      `Supabase Storage download failed for "${safeName}" (HTTP ${res.status}).`
    );
  }

  async deleteStoredFile(storedFilename: string): Promise<void> {
    const { url, serviceKey, bucket } = this.getConfig();
    const safeName = path.basename(storedFilename);
    await fetch(
      `${url}/storage/v1/object/${encodeURIComponent(bucket)}/${encodeURIComponent(safeName)}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          apikey: serviceKey,
        },
      }
    ).catch(() => undefined);
  }
}

let cachedMode: string | null = null;
let cachedStorage: StorageProvider | null = null;

export function getStorageProvider(): StorageProvider {
  const mode = (process.env.STORAGE_PROVIDER || "local").trim().toLowerCase();
  if (mode === "firebase") {
    throw new Error(
      "Firebase Storage provider is intentionally unimplemented. Use STORAGE_PROVIDER=local or STORAGE_PROVIDER=supabase."
    );
  }
  if (mode !== "local" && mode !== "supabase") {
    throw new Error(`Unsupported STORAGE_PROVIDER: "${mode}".`);
  }
  if (!cachedStorage || cachedMode !== mode) {
    cachedMode = mode;
    cachedStorage =
      mode === "supabase"
        ? new SupabaseStorageProvider()
        : new LocalDiskStorageProvider();
  }
  return cachedStorage;
}
