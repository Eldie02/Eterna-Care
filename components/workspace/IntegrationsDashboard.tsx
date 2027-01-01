"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { emitDatabaseSync, useDatabaseSync } from "@/lib/utils/client-sync";
import type {
  CustomerRecord,
  NotificationChannel,
  NotificationRecord,
  NotificationTemplateType,
  WebhookEventRecord,
} from "@/types/domain";

type IntegrationTab = "notifications" | "webhooks";

export function IntegrationsDashboard() {
  const [activeTab, setActiveTab] = useState<IntegrationTab>("notifications");
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [webhooks, setWebhooks] = useState<WebhookEventRecord[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);

  // Dispatch Notification Form
  const [customerId, setCustomerId] = useState("");
  const [channel, setChannel] = useState<NotificationChannel>("SMS");
  const [templateType, setTemplateType] = useState<NotificationTemplateType>("ORDER_UPDATE");
  const [recipient, setRecipient] = useState("+63 917 555 0142");
  const [subject, setSubject] = useState("Chapel Schedule Update");
  const [messageBody, setMessageBody] = useState(
    "MCC EternaCare: Your viewing chapel schedule has been confirmed by our Mati City desk."
  );
  const [simulateHttp503, setSimulateHttp503] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [nRes, wRes, cRes] = await Promise.all([
        fetch("/api/notifications", { cache: "no-store" }),
        fetch("/api/integrations/webhooks/paymongo", { cache: "no-store" }),
        fetch("/api/customers", { cache: "no-store" }),
      ]);
      if (nRes.ok) {
        const d = (await nRes.json()) as { notifications: NotificationRecord[] };
        setNotifications(d.notifications || []);
      }
      if (wRes.ok) {
        const d = (await wRes.json()) as { events: WebhookEventRecord[] };
        setWebhooks(d.events || []);
      }
      if (cRes.ok) {
        const d = (await cRes.json()) as { customers: CustomerRecord[] };
        setCustomers(d.customers || []);
        if (d.customers?.length) {
          setCustomerId((p) => p || String(d.customers[0].customerId));
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useDatabaseSync(loadAll);

  async function handleDispatchNotification(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    const res = await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: customerId ? Number(customerId) : null,
        channel,
        templateType,
        recipientAddress: recipient,
        subject,
        messageBody,
        simulateHttp503,
      }),
    });
    const d = (await res.json()) as {
      ok: boolean;
      error?: string;
      notification?: NotificationRecord;
    };
    if (!res.ok || !d.ok) {
      setBanner({ tone: "err", text: d.error || "Dispatch failed." });
      return;
    }
    setBanner({
      tone: simulateHttp503 ? "err" : "ok",
      text: simulateHttp503
        ? `TC-10 Simulated HTTP 503 recorded on NTF-${d.notification?.notificationId} (Status: ${d.notification?.deliveryStatus}, Next Retry: ${d.notification?.nextRetryAt}).`
        : `Simulated ${channel} persisted in notification outbox (NTF-${d.notification?.notificationId}, HTTP ${d.notification?.lastHttpCode}).`,
    });
    emitDatabaseSync("notifications");
    await loadAll();
  }

  async function handleRunT5Reminders() {
    setBanner(null);
    const res = await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "RUN_T5_REMINDERS", daysAhead: 30 }),
    });
    const d = (await res.json()) as {
      ok: boolean;
      dispatchedCount?: number;
      skippedDuplicates?: number;
    };
    if (res.ok && d.ok) {
      setBanner({
        tone: "ok",
        text: `T-5 Pre-Need Reminder Batch completed: ${d.dispatchedCount} new reminder(s) logged, ${d.skippedDuplicates} duplicate(s) skipped by dedupe key.`,
      });
      emitDatabaseSync("notifications");
      await loadAll();
    }
  }

  async function handleRetryNotification(id: number, simulate503Again: boolean) {
    setBanner(null);
    const res = await fetch(`/api/notifications/${id}/retry`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ simulateHttp503Again: simulate503Again }),
    });
    const d = (await res.json()) as { ok: boolean; notification?: NotificationRecord };
    if (res.ok && d.ok) {
      setBanner({
        tone: simulate503Again ? "err" : "ok",
        text: `Notification #${id} attempt #${d.notification?.attemptCount}: ${d.notification?.deliveryStatus} (HTTP ${d.notification?.lastHttpCode}).`,
      });
      emitDatabaseSync("notifications");
      await loadAll();
    }
  }

  async function handleSimulateWebhook(mode: "valid" | "tampered") {
    setBanner(null);
    const payload = JSON.stringify({
      id: `evt_sim_${mode}_${Date.now()}`,
      event: "checkout_session.payment.paid",
      amount_php: 3500,
      contract_no: "IC-PN-2026-8821",
    });

    const res = await fetch("/api/integrations/webhooks/paymongo", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-eternacare-simulate-webhook": mode,
      },
      body: payload,
    });
    const d = (await res.json()) as { ok: boolean; code?: string; message?: string };
    setBanner({
      tone: res.status === 200 ? "ok" : "err",
      text: `HTTP ${res.status} (${d.code}): ${d.message}`,
    });
    await loadAll();
  }

  const retryingCount = notifications.filter((n) => n.deliveryStatus === "RETRYING").length;
  const rejectedWebhookCount = webhooks.filter((w) => !w.hmacValid).length;

  return (
    <div className="flex flex-col gap-6">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">NOTIFICATION OUTBOX</p>
          <p className="mt-2 font-serif text-[28px] font-semibold text-[#062f58]">{notifications.length}</p>
          <p className="mt-1 font-sans text-[12px] text-[#309a62]">Simulated SMS / Email / In-App</p>
        </div>
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">RETRY QUEUE (HTTP 503)</p>
          <p className="mt-2 font-serif text-[28px] font-semibold text-[#0a5b91]">{retryingCount}</p>
          <p className="mt-1 font-sans text-[12px] text-[#475569]">Exponential backoff 30s→1920s</p>
        </div>
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">WEBHOOK EVENTS</p>
          <p className="mt-2 font-serif text-[28px] font-semibold text-[#062f58]">{webhooks.length}</p>
          <p className="mt-1 font-sans text-[12px] text-[#475569]">PayMongo HMAC-SHA256</p>
        </div>
        <div className="rounded-[16px] border border-[#a0dbf3]/80 bg-white p-5">
          <p className="font-sans text-[12px] font-semibold text-[#0a5b91]">BLOCKED TAMPERED (401)</p>
          <p className="mt-2 font-serif text-[28px] font-semibold text-[#062f58]">{rejectedWebhookCount}</p>
          <p className="mt-1 font-sans text-[12px] text-[#309a62]">TC-07 Guard Verified</p>
        </div>
      </section>

      {banner && (
        <div
          role="status"
          className={`flex items-center justify-between rounded-[12px] border px-4 py-3 font-sans text-[13.5px] font-medium ${
            banner.tone === "ok"
              ? "border-[#309a62]/45 bg-[#309a62]/10 text-[#062f58]"
              : "border-[#062f58] bg-[#a0dbf3]/30 text-[#062f58]"
          }`}
        >
          <span>{banner.text}</span>
          <button type="button" onClick={() => setBanner(null)} className="cursor-pointer font-bold">
            ✕
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2 rounded-[14px] border border-[#a0dbf3]/80 bg-white p-2">
        <button
          type="button"
          onClick={() => setActiveTab("notifications")}
          className={`cursor-pointer rounded-[10px] px-4 py-2 font-sans text-[13px] font-semibold ${
            activeTab === "notifications"
              ? "bg-[#062f58] text-white"
              : "text-[#062f58] hover:bg-[#a0dbf3]/25"
          }`}
        >
          Module H: Notification Center &amp; TC-10 Retries
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("webhooks")}
          className={`cursor-pointer rounded-[10px] px-4 py-2 font-sans text-[13px] font-semibold ${
            activeTab === "webhooks"
              ? "bg-[#062f58] text-white"
              : "text-[#062f58] hover:bg-[#a0dbf3]/25"
          }`}
        >
          TC-07: PayMongo Webhook HMAC Guard
        </button>
      </div>

      {loading && <div className="h-[220px] animate-pulse rounded-[16px] bg-[#a0dbf3]/20" />}

      {/* TAB 1: NOTIFICATION CENTER */}
      {!loading && activeTab === "notifications" && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.45fr_1fr]">
          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
              <div>
                <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
                  Persistent Notification Outbox (Simulated Providers)
                </h2>
                <p className="font-sans text-[12px] text-[#475569]">
                  Records simulated Semaphore SMS &amp; SendGrid Email attempts in Supabase without claiming external carrier transmission.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunT5Reminders}
                className="h-[36px] cursor-pointer rounded-[8px] bg-[#0a5b91] px-3.5 font-sans text-[12.5px] font-semibold text-white hover:bg-[#062f58]"
              >
                Run T-5 Reminder Batch
              </button>
            </div>

            <div className="flex flex-col gap-3">
              {notifications.map((n) => (
                <article key={n.notificationId} className="rounded-[12px] border border-[#a0dbf3]/80 bg-[#a0dbf3]/8 p-3.5 font-sans text-[13px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11.5px] font-bold text-[#062f58]">
                      NTF-{n.notificationId} · {n.channel} → {n.recipientAddress}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-bold ${
                        n.deliveryStatus === "SENT_SIMULATED"
                          ? "bg-[#309a62]/15 text-[#309a62]"
                          : "border border-[#062f58]/40 bg-[#a0dbf3]/35 text-[#062f58]"
                      }`}
                    >
                      {n.deliveryStatus} · HTTP {n.lastHttpCode ?? "—"} (Attempt {n.attemptCount}/{n.maxAttempts})
                    </span>
                  </div>
                  <p className="mt-1 font-semibold text-[#062f58]">{n.subject}</p>
                  <p className="mt-0.5 text-[12px] text-[#475569]">{n.messageBody}</p>
                  {n.attempts && n.attempts.length > 0 && (
                    <div className="mt-2 rounded-[8px] bg-white px-3 py-1.5 font-mono text-[11px] text-[#475569]">
                      {n.attempts.map((a) => (
                        <div key={a.attemptId}>
                          Attempt #{a.attemptNumber}: HTTP {a.httpStatus} · Backoff {a.backoffSeconds}s · {a.responseSummary}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleRetryNotification(n.notificationId, false)}
                      className="cursor-pointer rounded-[7px] bg-[#309a62] px-2.5 py-1 text-[11.5px] font-semibold text-white"
                    >
                      Manual Resend / Recover (200)
                    </button>
                    {n.deliveryStatus !== "FAILED" && (
                      <button
                        type="button"
                        onClick={() => handleRetryNotification(n.notificationId, true)}
                        className="cursor-pointer rounded-[7px] border border-[#062f58]/40 px-2.5 py-1 text-[11.5px] font-semibold text-[#062f58]"
                      >
                        Simulate Next 503 Backoff
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-5">
            <h2 className="font-serif text-[20px] font-semibold text-[#062f58]">
              Dispatch Simulated Notification
            </h2>
            <form onSubmit={handleDispatchNotification} className="mt-3 flex flex-col gap-3 font-sans text-[13px]">
              <select
                value={customerId}
                onChange={(e) => {
                  setCustomerId(e.target.value);
                  const found = customers.find((c) => String(c.customerId) === e.target.value);
                  if (found) {
                    setRecipient(channel === "EMAIL" ? found.email : found.mobileNo);
                  }
                }}
                className="h-[38px] rounded-[8px] border border-[#94a3b8] bg-white px-3"
              >
                {customers.map((c) => (
                  <option key={c.customerId} value={c.customerId}>{c.fullName}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select value={channel} onChange={(e) => setChannel(e.target.value as NotificationChannel)} className="h-[38px] rounded-[8px] border border-[#94a3b8] bg-white px-2.5">
                  <option value="SMS">SMS (Semaphore Sim)</option>
                  <option value="EMAIL">Email (SendGrid Sim)</option>
                  <option value="IN_APP">In-App Drawer</option>
                </select>
                <select value={templateType} onChange={(e) => setTemplateType(e.target.value as NotificationTemplateType)} className="h-[38px] rounded-[8px] border border-[#94a3b8] bg-white px-2.5">
                  <option value="ORDER_UPDATE">Order Update</option>
                  <option value="BOOKING_CONFIRMATION">Booking Confirmation</option>
                  <option value="T5_REMINDER">T-5 Reminder</option>
                  <option value="SYSTEM_ALERT">System Alert</option>
                </select>
              </div>
              <input required value={recipient} onChange={(e) => setRecipient(e.target.value)} placeholder="Phone or Email" className="h-[38px] rounded-[8px] border border-[#94a3b8] px-3" />
              <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="h-[38px] rounded-[8px] border border-[#94a3b8] px-3" />
              <textarea rows={3} required value={messageBody} onChange={(e) => setMessageBody(e.target.value)} className="rounded-[8px] border border-[#94a3b8] p-2.5" />
              <label className="flex cursor-pointer items-center gap-2 font-semibold text-[#062f58]">
                <input
                  type="checkbox"
                  checked={simulateHttp503}
                  onChange={(e) => setSimulateHttp503(e.target.checked)}
                />
                Simulate HTTP 503 Gateway Failure (TC-10 Backoff Queue)
              </label>
              <button type="submit" className="h-[40px] cursor-pointer rounded-[9px] bg-[#062f58] font-semibold text-white hover:bg-[#0a5b91]">
                Dispatch Notification
              </button>
            </form>
          </section>
        </div>
      )}

      {/* TAB 2: TC-07 WEBHOOK HMAC TESTER */}
      {!loading && activeTab === "webhooks" && (
        <section className="rounded-[18px] border border-[#a0dbf3]/80 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-[21px] font-semibold text-[#062f58]">
                TC-07: PayMongo Webhook HMAC-SHA256 Signature Validator
              </h2>
              <p className="mt-1 font-sans text-[13px] text-[#475569]">
                Webhook secrets remain strictly server-side (`PAYMONGO_WEBHOOK_SECRET`). Tampered signatures are rejected with HTTP 401 and logged to `audit_logs`.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleSimulateWebhook("valid")}
                className="h-[40px] cursor-pointer rounded-[9px] bg-[#309a62] px-4 font-sans text-[13px] font-semibold text-white hover:bg-[#062f58]"
              >
                Test Valid HMAC (Expect 200)
              </button>
              <button
                type="button"
                onClick={() => handleSimulateWebhook("tampered")}
                className="h-[40px] cursor-pointer rounded-[9px] bg-[#062f58] px-4 font-sans text-[13px] font-semibold text-white hover:bg-[#0a5b91]"
              >
                Simulate Tampered HMAC (TC-07 → 401)
              </button>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left font-sans text-[12.5px]">
              <thead>
                <tr className="border-b border-[#a0dbf3] bg-[#a0dbf3]/15 text-[11px] font-semibold text-[#062f58]">
                  <th className="p-2.5">RECEIVED</th>
                  <th className="p-2.5">EVENT ID</th>
                  <th className="p-2.5">EVENT TYPE</th>
                  <th className="p-2.5">HMAC VALID</th>
                  <th className="p-2.5">HTTP STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#a0dbf3]/40">
                {webhooks.map((w) => (
                  <tr key={w.webhookId}>
                    <td className="p-2.5 font-mono text-[11.5px] text-[#475569]">{w.receivedAt}</td>
                    <td className="p-2.5 font-mono font-semibold text-[#062f58]">{w.externalEventId}</td>
                    <td className="p-2.5">{w.eventType}</td>
                    <td className="p-2.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-bold ${
                          w.hmacValid
                            ? "bg-[#309a62]/15 text-[#309a62]"
                            : "bg-[#062f58] text-white"
                        }`}
                      >
                        {w.hmacValid ? "VALID" : "REJECTED"}
                      </span>
                    </td>
                    <td className="p-2.5 font-mono font-bold text-[#0a5b91]">HTTP {w.httpStatusReturned}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
