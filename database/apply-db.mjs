import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");

const migrationPath = path.join(__dirname, "migrations", "001_initial_schema.sql");
const seedPath = path.join(__dirname, "seeds", "001_seed_demo_data.sql");
const combinedPath = path.join(__dirname, "eterna_care.sql");

const migrationSql = fs.readFileSync(migrationPath, "utf8");
const seedSql = fs.readFileSync(seedPath, "utf8");

const combinedHeader = `-- ============================================================================
-- EternaCare — Complete phpMyAdmin-Importable MySQL Database Dump
-- Includes 27 Normalized 3NF Tables + Demonstration Seed Records (All 5 Actors)
-- Import directly in XAMPP phpMyAdmin or run: node database/apply-db.mjs
-- ============================================================================\n\n`;

const fullSql = combinedHeader + migrationSql + "\n\n" + seedSql;
fs.writeFileSync(combinedPath, fullSql, "utf8");
console.log(`[OK] Generated ${combinedPath} (${Buffer.byteLength(fullSql)} bytes)`);

// Create local private storage directory + genuine minimal PDF for IC-PN-2026-8821
const uploadsDir = path.join(projectRoot, "storage", "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });
const samplePdfPath = path.join(uploadsDir, "IC-PN-2026-8821-Signed-Agreement.pdf");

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
const pdfSize = fs.statSync(samplePdfPath).size;

const conn = await mysql.createConnection({
  host: process.env.MYSQL_HOST || "127.0.0.1",
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD || "",
  multipleStatements: true,
});

try {
  await conn.query(fullSql);
  await conn.execute(
    "UPDATE `eterna_care`.`documents` SET `size_bytes` = ? WHERE `document_id` = 1",
    [pdfSize]
  );
  const [tables] = await conn.query(
    "SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = 'eterna_care' ORDER BY TABLE_NAME"
  );
  const [[installmentSum]] = await conn.query(
    "SELECT COUNT(*) AS cnt, SUM(amount_due) AS total_due, SUM(amount_paid) AS total_paid FROM `eterna_care`.`pre_need_installments` WHERE contract_id = 1"
  );
  console.log(`[OK] Applied schema + seed to MySQL 'eterna_care' (${tables.length} tables).`);
  console.log(
    `[OK] Verified IC-PN-2026-8821 installments: count=${installmentSum.cnt}, total_due=${installmentSum.total_due}, total_paid=${installmentSum.total_paid}`
  );
} finally {
  await conn.end();
}
