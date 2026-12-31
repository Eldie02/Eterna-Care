import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  handleApiError,
  optionalString,
  requireEnum,
  requireString,
} from "@/lib/validations/validators";
import type {
  NotificationChannel,
  NotificationDeliveryStatus,
  NotificationTemplateType,
} from "@/types/domain";

const CHANNELS: readonly NotificationChannel[] = ["SMS", "EMAIL", "IN_APP"];
const TEMPLATES: readonly NotificationTemplateType[] = [
  "BOOKING_CONFIRMATION",
  "DIGITAL_RECEIPT",
  "T5_REMINDER",
  "ORDER_UPDATE",
  "PERMIT_CLEARED",
  "SYSTEM_ALERT",
];
const STATUSES: readonly NotificationDeliveryStatus[] = [
  "QUEUED",
  "SENT_SIMULATED",
  "RETRYING",
  "FAILED",
];

export async function GET(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request);
    if (!auth.ok) return auth.response;

    const repos = getRepositories();
    const statusParam = request.nextUrl.searchParams.get("status");
    const status =
      statusParam &&
      STATUSES.includes(statusParam as NotificationDeliveryStatus)
        ? (statusParam as NotificationDeliveryStatus)
        : undefined;

    if (auth.session.user.actorCode === "ACT-01") {
      if (!auth.session.customerId) {
        return NextResponse.json({
          ok: true,
          notifications: [],
          unreadCount: 0,
        });
      }
      const notifications = await repos.notifications.listNotifications({
        customerId: auth.session.customerId,
        status,
      });
      const unreadCount = notifications.filter((n) => !n.isRead).length;
      return NextResponse.json({ ok: true, notifications, unreadCount });
    }

    const customerIdParam = request.nextUrl.searchParams.get("customerId");
    const notifications = await repos.notifications.listNotifications({
      customerId: customerIdParam ? Number(customerIdParam) : undefined,
      status,
    });
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return NextResponse.json({ ok: true, notifications, unreadCount });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-02", "ACT-03", "ACT-04", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as Record<string, unknown>;
    const repos = getRepositories();

    // T-5 Pre-Need Installment Reminder Generator Batch
    if (body.action === "RUN_T5_REMINDERS") {
      const daysAhead = body.daysAhead ? Number(body.daysAhead) : 10;
      const simulateHttp503 = Boolean(body.simulateHttp503);
      const dueList =
        await repos.preNeed.listUpcomingRemindersDueWithinDays(daysAhead);

      const created: unknown[] = [];
      let skippedDuplicates = 0;

      for (const entry of dueList) {
        const dedupeKey = `t5-${entry.contract.contractNumber}-${entry.installment.installmentNo}`;
        const res = await repos.notifications.enqueueAndDispatchSimulated({
          customerId: entry.contract.customerId,
          recipientAddress: entry.customerMobile,
          channel: "SMS",
          templateType: "T5_REMINDER",
          subject: `T-5 Pre-Need Installment #${entry.installment.installmentNo} Reminder`,
          messageBody: `MCC EternaCare: Installment #${entry.installment.installmentNo} (PHP ${entry.installment.amountDue.toLocaleString("en-PH", { minimumFractionDigits: 2 })}) for Contract ${entry.contract.contractNumber} is due on ${entry.installment.dueDate}.`,
          relatedEntityType: "PRE_NEED_INSTALLMENT",
          relatedEntityRef: `${entry.contract.contractNumber}#${entry.installment.installmentNo}`,
          dedupeKey,
          simulateHttp503,
        });

        if (res.createdNew) {
          created.push(res.notification);
        } else {
          skippedDuplicates += 1;
        }
      }

      await repos.auditLogs.appendAuditLog({
        userId: auth.session.user.userId,
        actorName: auth.session.user.fullName,
        actorCode: auth.session.user.actorCode,
        actionCode: "T5_REMINDER_BATCH_DISPATCHED_SIM",
        entityTable: "notifications",
        entityRef: `BATCH-${created.length}`,
        details: {
          daysAhead,
          dispatchedNew: created.length,
          skippedDuplicates,
          simulateHttp503,
        },
        ipAddress: extractClientIp(request),
      });

      return NextResponse.json({
        ok: true,
        dispatchedCount: created.length,
        skippedDuplicates,
        notifications: created,
      });
    }

    const channel = requireEnum(
      body.channel || "SMS",
      CHANNELS,
      "Notification channel"
    );
    const templateType = requireEnum(
      body.templateType || "SYSTEM_ALERT",
      TEMPLATES,
      "Template type"
    );
    const recipientAddress = requireString(
      body.recipientAddress,
      "Recipient address",
      160
    );
    const subject = requireString(body.subject, "Notification subject", 180);
    const messageBody = requireString(
      body.messageBody,
      "Notification message",
      1000
    );
    const customerId = body.customerId ? Number(body.customerId) : null;
    const simulateHttp503 = Boolean(body.simulateHttp503);

    const { notification, createdNew } =
      await repos.notifications.enqueueAndDispatchSimulated({
        customerId,
        recipientAddress,
        channel,
        templateType,
        subject,
        messageBody,
        relatedEntityType: optionalString(body.relatedEntityType, 60),
        relatedEntityRef: optionalString(body.relatedEntityRef, 80),
        dedupeKey: optionalString(body.dedupeKey, 120),
        simulateHttp503,
      });

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: simulateHttp503
        ? "NOTIFICATION_HTTP503_SIMULATED_TC10"
        : "NOTIFICATION_DISPATCHED_SIM",
      entityTable: "notifications",
      entityRef: `NTF-${notification.notificationId}`,
      details: {
        channel,
        deliveryStatus: notification.deliveryStatus,
        lastHttpCode: notification.lastHttpCode,
        createdNew,
      },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json(
      { ok: true, notification, createdNew },
      { status: createdNew ? 201 : 200 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
