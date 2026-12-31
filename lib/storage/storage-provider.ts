import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

export interface ValidatedUploadResult {
  originalFilename: string;
  storedFilename: string;
  mimeType: string;
  sizeBytes: number;
  storageProvider: "local" | "firebase";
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

export class LocalDiskStorageProvider implements StorageProvider {
  async saveUploadedFile(file: File): Promise<ValidatedUploadResult> {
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

    const dir = getLocalStorageDir();
    await fs.mkdir(dir, { recursive: true });

    const uuid = crypto.randomUUID();
    const storedFilename = `${uuid}-${safeOriginal}`;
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

let cachedStorage: StorageProvider | null = null;

export function getStorageProvider(): StorageProvider {
  const mode = (process.env.STORAGE_PROVIDER || "local").trim().toLowerCase();
  if (mode === "firebase") {
    throw new Error(
      "Firebase Storage provider is reserved for Stage 2 production migration. Set STORAGE_PROVIDER=local for Stage 1."
    );
  }
  if (mode !== "local") {
    throw new Error(`Unsupported STORAGE_PROVIDER: "${mode}".`);
  }
  if (!cachedStorage) {
    cachedStorage = new LocalDiskStorageProvider();
  }
  return cachedStorage;
}
