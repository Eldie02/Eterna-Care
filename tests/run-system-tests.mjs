import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";
import { Client as PgClient } from "pg";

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

loadEnvLocal();

const BASE = process.env.TEST_BASE_URL || "http://127.0.0.1:3099";

async function createDbHarness() {
  const provider = (process.env.DATABASE_PROVIDER || "mysql").trim().toLowerCase();
  const isPostgres =
    provider === "supabase" || provider === "postgres" || provider === "postgresql";

  if (isPostgres) {
    const databaseUrl = process.env.DATABASE_URL?.trim();
    if (!databaseUrl) {
      throw new Error("DATABASE_URL is required when DATABASE_PROVIDER=supabase");
    }
    const parsed = new URL(databaseUrl);
    const isLocal =
      parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    if (!isLocal) parsed.searchParams.delete("sslmode");

    const client = new PgClient({
      connectionString: parsed.toString(),
      ssl: isLocal ? false : { rejectUnauthorized: false },
    });
    await client.connect();
    return {
      provider: "supabase",
      async query(mysqlSql, pgSql, params = []) {
        const res = await client.query(pgSql, params);
        return res.rows;
      },
      async close() {
        await client.end();
      },
    };
  }

  const conn = await mysql.createConnection({
    host: process.env.MYSQL_HOST || "127.0.0.1",
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD ?? "",
    database: process.env.MYSQL_DATABASE || "eterna_care",
  });
  return {
    provider: "mysql",
    async query(mysqlSql, _pgSql, params = []) {
      const [rows] = await conn.execute(mysqlSql, params);
      return rows;
    },
    async close() {
      await conn.end();
    },
  };
}

async function getFirebaseIdToken(mode, email, password) {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  if (!apiKey) return null;
  const endpoint =
    mode === "signup"
      ? `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(apiKey)}`
      : `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  const payload = await res.json();
  if (!res.ok || !payload.idToken) {
    return null;
  }
  return String(payload.idToken);
}

async function loginAs(email, password = "EternaCare@2026") {
  const idToken = await getFirebaseIdToken("signin", email, password);
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(
      idToken
        ? { email, idToken }
        : { email, clientAuthFailed: true }
    ),
  });
  const data = await res.json();
  const setCookie = res.headers.get("set-cookie") || "";
  const match = setCookie.match(/ec_session=([^;]+)/);
  return { status: res.status, data, cookie: match ? `ec_session=${match[1]}` : "", setCookie };
}

async function api(urlPath, { method = "GET", cookie = "", body, headers = {} } = {}) {
  const isForm = body instanceof FormData;
  const reqHeaders = { ...headers };
  if (cookie) reqHeaders.Cookie = cookie;
  if (body && !isForm && typeof body !== "string") {
    reqHeaders["Content-Type"] = "application/json";
  }
  const res = await fetch(`${BASE}${urlPath}`, {
    method,
    headers: reqHeaders,
    body: !body ? undefined : isForm || typeof body === "string" ? body : JSON.stringify(body),
    redirect: "manual",
  });
  const ct = res.headers.get("content-type") || "";
  const payload = ct.includes("application/json")
    ? await res.json()
    : ct.includes("application/pdf")
      ? Buffer.from(await res.arrayBuffer())
      : await res.text();
  return { status: res.status, headers: res.headers, payload };
}

const results = [];
async function test(name, fn) {
  await fn();
  results.push(name);
  console.log(`PASS: ${name}`);
}

async function main() {
  const db = await createDbHarness();

  try {
    // 1. Auth, HttpOnly Cookie & RBAC
    let famCookie = "";
    let opsCookie = "";
    let finCookie = "";
    let invCookie = "";
    let admCookie = "";

    await test("Auth: invalid password returns 401 and unauthenticated /portal redirects to /login", async () => {
      const bad = await loginAs("maria.santos@example.com", "WrongPassword!");
      assert.equal(bad.status, 401);
      const unauthPortal = await api("/portal");
      assert.equal(unauthPortal.status, 307);
      assert.match(unauthPortal.headers.get("location") || "", /\/login/);
    });

    await test("Auth & RBAC: all 5 actors login with HttpOnly cookie; ACT-01 blocked from /api/users (403)", async () => {
      const fam = await loginAs("maria.santos@example.com");
      assert.equal(fam.status, 200);
      assert.match(fam.setCookie, /HttpOnly/i);
      famCookie = fam.cookie;

      const me = await api("/api/auth/me", { cookie: famCookie });
      assert.equal(me.status, 200);
      assert.equal(me.payload.user.actorCode, "ACT-01");

      const forbidden = await api("/api/users", { cookie: famCookie });
      assert.equal(forbidden.status, 403);

      opsCookie = (await loginAs("director@mccfuneral.ph")).cookie;
      finCookie = (await loginAs("cashier@mccfuneral.ph")).cookie;
      invCookie = (await loginAs("inventory@mccfuneral.ph")).cookie;
      admCookie = (await loginAs("gm@mccfuneral.ph")).cookie;
      assert.ok(opsCookie && finCookie && invCookie && admCookie);
    });

    await test(`Auth: new family registration persists in ${db.provider} and issues session`, async () => {
      const regEmail = "elena.reyes.test@example.com";
      const regToken = await getFirebaseIdToken("signup", regEmail, "TestUser@2026");
      const reg = await api("/api/auth/register", {
        method: "POST",
        body: {
          idToken: regToken,
          fullName: "Elena Reyes",
          email: regEmail,
          mobileNo: "+63 917 888 1234",
          addressBarangay: "Brgy. Central",
          dpaConsent: true,
        },
      });
      assert.equal(reg.status, 201);
      assert.equal(reg.payload.user.actorCode, "ACT-01");
    });

    // 2. Inquiry -> Case Conversion -> P.D. 856 -> 5-Stage Progression Sync
    await test("Modules A & B: Family inquiry converts to case and 5-stage milestone syncs to Family Portal", async () => {
      const inq = await api("/api/inquiries", {
        method: "POST",
        cookie: famCookie,
        body: {
          contactName: "Maria Santos",
          contactPhone: "+63 917 555 0142",
          inquiryType: "IMMEDIATE_AT_NEED",
          preferredPackageId: 2,
          notes: "Automated integration test inquiry",
        },
      });
      assert.equal(inq.status, 201);
      const inquiryId = inq.payload.inquiry.inquiryId;

      const conv = await api(`/api/inquiries/${inquiryId}/convert`, {
        method: "POST",
        cookie: opsCookie,
        body: { deceasedFullName: "Mateo Santos", packageId: 2 },
      });
      assert.equal(conv.status, 201);
      const caseId = conv.payload.funeralCase.caseId;

      // Verify P.D. 856 hold blocks stage jump before verification
      const blocked = await api(`/api/funeral-cases/${caseId}`, {
        method: "PATCH",
        cookie: opsCookie,
        body: { action: "ADVANCE_STAGE", nextStage: "CHAPEL_VIEWING" },
      });
      assert.equal(blocked.status, 409);

      const verify = await api(`/api/funeral-cases/${caseId}`, {
        method: "PATCH",
        cookie: opsCookie,
        body: { action: "VERIFY_PD856", deathCertRef: "DC-2026-9991" },
      });
      assert.equal(verify.status, 200);
      assert.equal(verify.payload.funeralCase.pd856Verified, true);

      const advance = await api(`/api/funeral-cases/${caseId}`, {
        method: "PATCH",
        cookie: opsCookie,
        body: { action: "ADVANCE_STAGE", nextStage: "INTERMENT" },
      });
      assert.equal(advance.status, 200);

      const famCases = await api("/api/funeral-cases", { cookie: famCookie });
      const synced = famCases.payload.cases.find((c) => c.caseId === caseId);
      assert.equal(synced.currentStage, "INTERMENT");
    });

    // 3. UC-04 Pre-Need Enrollment & Duplicate Contract Rejection
    await test("UC-04: Pre-Need enrolls exact 36-month sum and rejects duplicate with ERR_DUP_CONTRACT_REF", async () => {
      const enroll = await api("/api/pre-need", {
        method: "POST",
        cookie: opsCookie,
        body: {
          customerId: 1,
          packageId: 2,
          contractNumber: "IC-PN-2026-9101",
          contractPrice: 85000.0,
          downpaymentAmount: 10000.0,
          termMonths: 36,
          enrollmentDate: "2026-12-31",
        },
      });
      assert.equal(enroll.status, 201);
      assert.equal(enroll.payload.installments.length, 36);

      const sumRows = await db.query(
        "SELECT COUNT(*) AS cnt, SUM(amount_due) AS total FROM pre_need_installments WHERE contract_id = ?",
        "SELECT COUNT(*) AS cnt, SUM(amount_due) AS total FROM pre_need_installments WHERE contract_id = $1",
        [enroll.payload.contract.contractId]
      );
      assert.equal(Number(sumRows[0].cnt), 36);
      assert.equal(Number(sumRows[0].total), 85000.0);

      const dup = await api("/api/pre-need", {
        method: "POST",
        cookie: opsCookie,
        body: {
          customerId: 1,
          packageId: 2,
          contractNumber: "IC-PN-2026-9101",
          contractPrice: 85000.0,
          downpaymentAmount: 10000.0,
          termMonths: 36,
          enrollmentDate: "2026-12-31",
        },
      });
      assert.equal(dup.status, 409);
      assert.equal(dup.payload.code, "ERR_DUP_CONTRACT_REF");
    });

    // 4. Dynamic Installment Payment & Duplicate Payment Prevention
    await test("Module E: Dynamic Installment #12 payment issues Official Receipt and blocks duplicate payment", async () => {
      const pay = await api("/api/payments", {
        method: "POST",
        cookie: famCookie,
        body: {
          mode: "INSTALLMENT_CHECKOUT",
          contractId: 1,
          installmentNo: 12,
          paymentChannel: "QR_PH",
        },
      });
      assert.equal(pay.status, 201);
      assert.match(pay.payload.receipt.receiptNumber, /^EC-OR-2026-\d+$/);
      assert.equal(pay.payload.receipt.amount, 3500);
      assert.equal(pay.payload.receipt.balanceAfter, 55000);

      const dupPay = await api("/api/payments", {
        method: "POST",
        cookie: famCookie,
        body: {
          mode: "INSTALLMENT_CHECKOUT",
          contractId: 1,
          installmentNo: 12,
          paymentChannel: "GCASH",
        },
      });
      assert.equal(dupPay.status, 409);
      assert.equal(dupPay.payload.code, "ERR_DUPLICATE_PAYMENT");
    });

    // 5. TC-07 Tampered Webhook HMAC Rejection
    await test("TC-07: Valid PayMongo HMAC returns 200; tampered HMAC returns 401 and writes audit log", async () => {
      const valid = await api("/api/integrations/webhooks/paymongo", {
        method: "POST",
        cookie: admCookie,
        headers: {
          "Content-Type": "application/json",
          "x-eternacare-simulate-webhook": "valid",
        },
        body: JSON.stringify({ id: "evt_test_valid_01", event: "checkout_session.payment.paid" }),
      });
      assert.equal(valid.status, 200);

      const tampered = await api("/api/integrations/webhooks/paymongo", {
        method: "POST",
        cookie: admCookie,
        headers: {
          "Content-Type": "application/json",
          "x-eternacare-simulate-webhook": "tampered",
        },
        body: JSON.stringify({ id: "evt_test_tampered_01", event: "checkout_session.payment.paid" }),
      });
      assert.equal(tampered.status, 401);
      assert.equal(tampered.payload.code, "ERR_INVALID_WEBHOOK_HMAC");

      const auditRows = await db.query(
        "SELECT action_code FROM audit_logs WHERE entity_ref = 'evt_test_tampered_01' LIMIT 1",
        "SELECT action_code FROM audit_logs WHERE entity_ref = 'evt_test_tampered_01' LIMIT 1"
      );
      assert.equal(auditRows[0]?.action_code, "SECURITY_WEBHOOK_HMAC_REJECTED");
    });

    // 6. TC-08 Concurrent Last-Unit Reservation Conflict
    await test("TC-08: Two concurrent reservations on 1-unit CSK-NAR-03 produce [201, 409] with alternatives", async () => {
      const prods = await db.query(
        "SELECT product_id FROM memorial_products WHERE sku = 'CSK-NAR-03'",
        "SELECT product_id FROM memorial_products WHERE sku = 'CSK-NAR-03'"
      );
      const narraId = Number(prods[0].product_id);

      const [r1, r2] = await Promise.all([
        api("/api/reservations", {
          method: "POST",
          cookie: famCookie,
          body: { productId: narraId, quantity: 1, inscriptionNotes: "Concurrent Buyer A" },
        }),
        api("/api/reservations", {
          method: "POST",
          cookie: famCookie,
          body: { productId: narraId, quantity: 1, inscriptionNotes: "Concurrent Buyer B" },
        }),
      ]);
      const statuses = [r1.status, r2.status].sort((a, b) => a - b);
      assert.deepEqual(statuses, [201, 409]);
      const loser = r1.status === 409 ? r1 : r2;
      assert.equal(loser.payload.code, "ERR_LAST_UNIT_CONFLICT");
      assert.ok(Array.isArray(loser.payload.alternatives) && loser.payload.alternatives.length > 0);
    });

    // 7. TC-09 Reason-Coded Stock Adjustment
    await test("TC-09: Stock adjustment rejects missing reason (400) and records valid Transit Damage adjustment", async () => {
      const missing = await api("/api/inventory/adjustments", {
        method: "POST",
        cookie: invCookie,
        body: { productId: 1, movementType: "MANUAL_ADJUSTMENT", adjustmentQty: -1, reasonCode: "" },
      });
      assert.equal(missing.status, 400);

      const okAdj = await api("/api/inventory/adjustments", {
        method: "POST",
        cookie: invCookie,
        body: {
          productId: 1,
          movementType: "MANUAL_ADJUSTMENT",
          adjustmentQty: -1,
          reasonCode: "Transit Damage",
          notes: "Minor corner scratch inspected",
        },
      });
      assert.equal(okAdj.status, 201);
      assert.equal(okAdj.payload.adjustment.reasonCode, "Transit Damage");
    });

    // 8. TC-10 Partial Delivery & HTTP 503 Exponential Backoff
    await test("TC-10: Partial supplier delivery sets PARTIAL and increments stock; HTTP 503 tracks exponential backoff", async () => {
      // Seeded PO #2 (PO-2026-0095) is APPROVED with item #3 (GRV-GRN-01: 2 of 6 received)
      const beforeInv = await db.query(
        "SELECT qty_on_hand FROM inventory WHERE product_id = 6",
        "SELECT qty_on_hand FROM inventory WHERE product_id = 6"
      );
      const prevOnHand = Number(beforeInv[0].qty_on_hand);

      const del = await api("/api/deliveries", {
        method: "POST",
        cookie: invCookie,
        body: {
          poId: 2,
          poItemId: 3,
          receivedQty: 2,
          deliveryReference: "DR-TEST-PARTIAL-02",
        },
      });
      assert.equal(del.status, 201);
      assert.equal(del.payload.purchaseOrder.deliveryStatus, "PARTIAL");

      const afterInv = await db.query(
        "SELECT qty_on_hand FROM inventory WHERE product_id = 6",
        "SELECT qty_on_hand FROM inventory WHERE product_id = 6"
      );
      assert.equal(Number(afterInv[0].qty_on_hand), prevOnHand + 2);

      // HTTP 503 simulated SMS failure + exponential backoff retry
      const sim503 = await api("/api/notifications", {
        method: "POST",
        cookie: admCookie,
        body: {
          customerId: 1,
          channel: "SMS",
          templateType: "ORDER_UPDATE",
          recipientAddress: "+63 917 555 0142",
          subject: "TC-10 Backoff Test",
          messageBody: "Testing persistent HTTP 503 exponential backoff",
          simulateHttp503: true,
        },
      });
      assert.equal(sim503.status, 201);
      assert.equal(sim503.payload.notification.deliveryStatus, "RETRYING");
      assert.equal(sim503.payload.notification.attempts[0].backoffSeconds, 30);

      const retry1 = await api(`/api/notifications/${sim503.payload.notification.notificationId}/retry`, {
        method: "POST",
        cookie: admCookie,
        body: { simulateHttp503Again: true },
      });
      assert.equal(retry1.status, 200);
      assert.equal(retry1.payload.notification.attemptCount, 2);
      assert.equal(retry1.payload.notification.attempts[1].backoffSeconds, 120);
    });

    // 9. Document Upload/Download & All 5 CSV Reports
    await test("Documents & Reports: PDF upload/download streams valid %PDF and all 5 CSV reports export", async () => {
      const pdfBytes = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n", "utf8");
      const form = new FormData();
      form.append("file", new Blob([pdfBytes], { type: "application/pdf" }), "test-agreement.pdf");
      form.append("ownerType", "PRE_NEED_CONTRACT");
      form.append("ownerId", "1");

      const up = await api("/api/documents", { method: "POST", cookie: famCookie, body: form });
      assert.equal(up.status, 201);

      const dl = await api(`/api/documents/${up.payload.document.documentId}`, { cookie: famCookie });
      assert.equal(dl.status, 200);
      assert.equal(dl.payload.subarray(0, 4).toString("utf8"), "%PDF");

      for (const [type, ck] of [
        ["sales", finCookie],
        ["aging", finCookie],
        ["chapels", admCookie],
        ["inventory", invCookie],
        ["audit", admCookie],
      ]) {
        const csvRes = await api(`/api/reports/${type}?format=csv`, { cookie: ck });
        assert.equal(csvRes.status, 200);
        assert.match(csvRes.headers.get("content-type") || "", /text\/csv/i);
        assert.ok(String(csvRes.payload).includes(","));
      }
    });

    await test("Auth: rate limiting returns 429 + Retry-After on repeated Register and Sign-In attempts", async () => {
      const regIp = { "x-forwarded-for": "203.0.113.10" };
      for (let i = 0; i < 5; i += 1) {
        const res = await api("/api/auth/register", {
          method: "POST",
          headers: regIp,
          body: { fullName: "Rate Test", email: "invalid-email", mobileNo: "123", password: "short", dpaConsent: false },
        });
        assert.equal(res.status, 400);
      }
      const blockedReg = await api("/api/auth/register", {
        method: "POST",
        headers: regIp,
        body: { fullName: "Rate Test", email: "invalid-email", mobileNo: "123", password: "short", dpaConsent: false },
      });
      assert.equal(blockedReg.status, 429);
      assert.equal(blockedReg.payload.code, "ERR_RATE_LIMITED");
      assert.ok(Number(blockedReg.headers.get("retry-after")) >= 1);

      const loginIp = { "x-forwarded-for": "203.0.113.20" };
      for (let i = 0; i < 12; i += 1) {
        const res = await api("/api/auth/login", {
          method: "POST",
          headers: loginIp,
          body: { email: "nobody@example.com", password: "WrongPassword!" },
        });
        assert.equal(res.status, 401);
      }
      const blockedLogin = await api("/api/auth/login", {
        method: "POST",
        headers: loginIp,
        body: { email: "nobody@example.com", password: "WrongPassword!" },
      });
      assert.equal(blockedLogin.status, 429);
      assert.equal(blockedLogin.payload.code, "ERR_RATE_LIMITED");
      assert.ok(Number(blockedLogin.headers.get("retry-after")) >= 1);
    });

    console.log(`\nALL ${results.length} INTEGRATION TESTS PASSED.`);
  } finally {
    await db.close();
  }
}

main().catch((err) => {
  console.error("INTEGRATION TEST FAILED:", err);
  process.exit(1);
});
