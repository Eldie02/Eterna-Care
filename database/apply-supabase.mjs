import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");

function loadEnvLocal() {
  const envPath = path.join(projectRoot, ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

function buildClientConfig(databaseUrl) {
  const parsed = new URL(databaseUrl);
  const isLocal =
    parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  if (!isLocal) {
    // Strip sslmode so pg-connection-string does not override rejectUnauthorized: false for Supabase poolers.
    parsed.searchParams.delete("sslmode");
  }
  return {
    connectionString: parsed.toString(),
    ssl: isLocal ? false : { rejectUnauthorized: false },
  };
}

loadEnvLocal();

const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) {
  console.error(
    "[ERROR] DATABASE_URL is not set. Add your Supabase Pooler URI to .env.local or pass DATABASE_URL in the environment."
  );
  process.exit(1);
}

const schemaPath = path.join(__dirname, "supabase", "001_initial_schema.sql");
const seedPath = path.join(__dirname, "supabase", "001_seed_demo_data.sql");
const schemaSql = fs.readFileSync(schemaPath, "utf8");
const seedSql = fs.readFileSync(seedPath, "utf8");

// Ensure local private storage directory + genuine minimal PDF for IC-PN-2026-8821
const uploadsDir = path.join(projectRoot, "storage", "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });
const sampleFilename = "IC-PN-2026-8821-Signed-Agreement.pdf";
const samplePdfPath = path.join(uploadsDir, sampleFilename);

const minimalPdf = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>
endobj
4 0 obj
<< /Length 384 >>
stream
BT
/F1 18 Tf
54 720 Td
(MCC FUNERAL CORPORATION - MATI CITY) Tj
/F1 13 Tf
0 -26 Td
(EternaCare R.A. 9829 Pre-Need Service Agreement Record) Tj
/F1 11 Tf
0 -32 Td
(Contract Reference: IC-PN-2026-8821) Tj
0 -20 Td
(Planholder: Maria Santos | Brgy. Menzi, Mati City, Davao Oriental) Tj
0 -20 Td
(Plan: 36-Month Heritage Advance Plan | Total Contract: PHP 90,000.00) Tj
0 -20 Td
(Authorized Issuer: Eternal Plans Philippines - IC-Authorized) Tj
0 -28 Td
(Protected under R.A. 10173 Data Privacy Act of 2012.) Tj
ET
endstream
endobj
5 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000677 00000 n 
trailer
<< /Size 6 /Root 1 0 R >>
startxref
747
%%EOF
`;
fs.writeFileSync(samplePdfPath, minimalPdf, "utf8");
const pdfBuffer = fs.readFileSync(samplePdfPath);
const pdfSize = pdfBuffer.byteLength;

async function syncSeedPdfToSupabaseStorageIfEnabled() {
  const mode = (process.env.STORAGE_PROVIDER || "local").trim().toLowerCase();
  const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (mode !== "supabase" || !supabaseUrl || !serviceKey) return;

  const bucket =
    process.env.SUPABASE_STORAGE_BUCKET?.trim() || "eternacare-documents";
  const authHeaders = {
    Authorization: `Bearer ${serviceKey}`,
    apikey: serviceKey,
  };

  await fetch(`${supabaseUrl}/storage/v1/bucket`, {
    method: "POST",
    headers: { ...authHeaders, "Content-Type": "application/json" },
    body: JSON.stringify({ id: bucket, name: bucket, public: false }),
  }).catch(() => undefined);

  const up = await fetch(
    `${supabaseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${encodeURIComponent(sampleFilename)}`,
    {
      method: "POST",
      headers: {
        ...authHeaders,
        "Content-Type": "application/pdf",
        "x-upsert": "true",
      },
      body: pdfBuffer,
    }
  );
  if (up.ok) {
    console.log(
      `[OK] Uploaded seeded agreement PDF to Supabase Storage bucket '${bucket}'.`
    );
  } else {
    console.warn(
      `[WARN] Could not upload seeded PDF to Supabase Storage (${up.status}): ${await up.text()}`
    );
  }
}

const client = new Client(buildClientConfig(databaseUrl));
await client.connect();

try {
  await client.query("BEGIN");
  await client.query(schemaSql);
  await client.query(seedSql);
  await client.query(
    "UPDATE public.documents SET size_bytes = $1 WHERE document_id = 1",
    [pdfSize]
  );
  await client.query("COMMIT");

  await syncSeedPdfToSupabaseStorageIfEnabled();

  const tablesRes = await client.query(
    `SELECT tablename, rowsecurity
     FROM pg_tables
     WHERE schemaname = 'public'
     ORDER BY tablename`
  );
  const rlsCount = tablesRes.rows.filter((r) => r.rowsecurity === true).length;

  const sumRes = await client.query(
    `SELECT COUNT(*)::int AS cnt,
            SUM(amount_due)::numeric(12,2) AS total_due,
            SUM(amount_paid)::numeric(12,2) AS total_paid
     FROM public.pre_need_installments
     WHERE contract_id = 1`
  );
  const s = sumRes.rows[0];

  console.log(
    `[OK] Applied schema + seed to Supabase PostgreSQL (${tablesRes.rows.length} tables, ${rlsCount}/${tablesRes.rows.length} with RLS enabled).`
  );
  console.log(
    `[OK] Verified IC-PN-2026-8821 installments: count=${s.cnt}, total_due=${s.total_due}, total_paid=${s.total_paid}`
  );
} catch (err) {
  await client.query("ROLLBACK").catch(() => undefined);
  throw err;
} finally {
  await client.end();
}
