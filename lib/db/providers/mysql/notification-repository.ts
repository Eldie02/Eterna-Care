import type { RowDataPacket } from "mysql2/promise";
import type { NotificationRepository } from "@/lib/db/interfaces/repositories";
import type {
  DocumentRecord,
  NotificationAttemptRecord,
  NotificationChannel,
  NotificationDeliveryStatus,
  NotificationRecord,
  NotificationTemplateType,
} from "@/types/domain";
import {
  executeStatement,
  queryRows,
  withMysqlTransaction,
} from "./mysql-pool";

// shortcut: Stage 1 persists simulated SMS/Email dispatches in MySQL without external carrier HTTP calls, upgrade to live Semaphore/SendGrid APIs when production credentials are configured.
function simulatedProviderForChannel(channel: NotificationChannel): string {
  if (channel === "SMS") return "semaphore_sms_sim";
  if (channel === "EMAIL") return "sendgrid_mail_sim";
  return "eternacare_inapp";
}

function computeExponentialBackoffSeconds(attemptNumber: number): number {
  // TC-10 exponential backoff schedule: 30s -> 120s -> 480s -> 1920s
  return 30 * Math.pow(4, Math.max(0, attemptNumber - 1));
}

function mapDocumentRow(r: RowDataPacket): DocumentRecord {
  return {
    documentId: Number(r.document_id),
    ownerType: r.owner_type as DocumentRecord["ownerType"],
    ownerId: Number(r.owner_id),
    originalFilename: String(r.original_filename),
    storedFilename: String(r.stored_filename),
    mimeType: String(r.mime_type),
    sizeBytes: Number(r.size_bytes),
    storageProvider: r.storage_provider as "local" | "firebase",
    createdAt: String(r.created_at),
  };
}

function mapNotificationRow(
  r: RowDataPacket,
  attempts?: NotificationAttemptRecord[]
): NotificationRecord {
  return {
    notificationId: Number(r.notification_id),
    customerId: r.customer_id ? Number(r.customer_id) : null,
    customerName: r.customer_name ? String(r.customer_name) : null,
    recipientAddress: String(r.recipient_address),
    channel: r.channel as NotificationChannel,
    templateType: r.template_type as NotificationTemplateType,
    subject: String(r.subject),
    messageBody: String(r.message_body),
    relatedEntityType: r.related_entity_type
      ? String(r.related_entity_type)
      : null,
    relatedEntityRef: r.related_entity_ref ? String(r.related_entity_ref) : null,
    deliveryStatus: r.delivery_status as NotificationDeliveryStatus,
    attemptCount: Number(r.attempt_count),
    maxAttempts: Number(r.max_attempts),
    nextRetryAt: r.next_retry_at ? String(r.next_retry_at) : null,
    lastHttpCode:
      r.last_http_code !== null && r.last_http_code !== undefined
        ? Number(r.last_http_code)
        : null,
    isRead: Boolean(r.is_read),
    sentAt: r.sent_at ? String(r.sent_at) : null,
    createdAt: String(r.created_at),
    attempts,
  };
}

export class MySQLNotificationRepository implements NotificationRepository {
  private async loadAttemptsMap(
    notificationIds: number[]
  ): Promise<Map<number, NotificationAttemptRecord[]>> {
    const map = new Map<number, NotificationAttemptRecord[]>();
    if (!notificationIds.length) return map;
    const placeholders = notificationIds.map(() => "?").join(",");
    const rows = await queryRows<RowDataPacket>(
      `SELECT * FROM notification_attempts
       WHERE notification_id IN (${placeholders})
       ORDER BY attempt_number ASC`,
      notificationIds
    );
    for (const r of rows) {
      const nid = Number(r.notification_id);
      const list = map.get(nid) ?? [];
      list.push({
        attemptId: Number(r.attempt_id),
        notificationId: nid,
        attemptNumber: Number(r.attempt_number),
        simulatedProvider: String(r.simulated_provider),
        httpStatus: Number(r.http_status),
        responseSummary: String(r.response_summary),
        backoffSeconds: Number(r.backoff_seconds),
        attemptedAt: String(r.attempted_at),
      });
      map.set(nid, list);
    }
    return map;
  }

  async listNotifications(filters?: {
    customerId?: number;
    status?: NotificationDeliveryStatus;
  }): Promise<NotificationRecord[]> {
    const clauses: string[] = [];
    const params: unknown[] = [];

    if (filters?.customerId) {
      clauses.push("n.customer_id = ?");
      params.push(filters.customerId);
    }
    if (filters?.status) {
      clauses.push("n.delivery_status = ?");
      params.push(filters.status);
    }

    const whereSql = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const rows = await queryRows<RowDataPacket>(
      `SELECT n.*, cu.full_name AS customer_name
       FROM notifications n
       LEFT JOIN customers cu ON cu.customer_id = n.customer_id
       ${whereSql}
       ORDER BY n.notification_id DESC
       LIMIT 150`,
      params
    );
    const ids = rows.map((r) => Number(r.notification_id));
    const attemptsMap = await this.loadAttemptsMap(ids);
    return rows.map((r) =>
      mapNotificationRow(r, attemptsMap.get(Number(r.notification_id)) ?? [])
    );
  }

  async findById(notificationId: number): Promise<NotificationRecord | null> {
    const rows = await queryRows<RowDataPacket>(
      `SELECT n.*, cu.full_name AS customer_name
       FROM notifications n
       LEFT JOIN customers cu ON cu.customer_id = n.customer_id
       WHERE n.notification_id = ?
       LIMIT 1`,
      [notificationId]
    );
    if (!rows.length) return null;
    const attemptsMap = await this.loadAttemptsMap([notificationId]);
    return mapNotificationRow(rows[0], attemptsMap.get(notificationId) ?? []);
  }

  async enqueueAndDispatchSimulated(input: {
    customerId?: number | null;
    recipientAddress: string;
    channel: NotificationChannel;
    templateType: NotificationTemplateType;
    subject: string;
    messageBody: string;
    relatedEntityType?: string | null;
    relatedEntityRef?: string | null;
    dedupeKey?: string | null;
    simulateHttp503?: boolean;
  }): Promise<{ notification: NotificationRecord; createdNew: boolean }> {
    const txOut = await withMysqlTransaction(async (conn) => {
      if (input.dedupeKey) {
        const existing = await queryRows<RowDataPacket>(
          `SELECT notification_id FROM notifications WHERE dedupe_key = ? LIMIT 1 FOR UPDATE`,
          [input.dedupeKey],
          conn
        );
        if (existing.length) {
          return {
            notificationId: Number(existing[0].notification_id),
            createdNew: false,
          };
        }
      }

      const provider = simulatedProviderForChannel(input.channel);
      const prefixedBody = input.messageBody.startsWith("[SIMULATED")
        ? input.messageBody
        : `[SIMULATED ${input.channel}] ${input.messageBody}`;

      if (input.simulateHttp503) {
        const backoffSec = computeExponentialBackoffSeconds(1);
        const ins = await executeStatement(
          `INSERT INTO notifications
           (customer_id, recipient_address, channel, template_type, subject, message_body, related_entity_type, related_entity_ref, delivery_status, attempt_count, max_attempts, next_retry_at, last_http_code, dedupe_key, is_read, sent_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'RETRYING', 1, 4, DATE_ADD(NOW(), INTERVAL ? SECOND), 503, ?, 0, NULL)`,
          [
            input.customerId ?? null,
            input.recipientAddress.trim(),
            input.channel,
            input.templateType,
            input.subject.trim(),
            prefixedBody,
            input.relatedEntityType ?? null,
            input.relatedEntityRef ?? null,
            backoffSec,
            input.dedupeKey ?? null,
          ],
          conn
        );

        await executeStatement(
          `INSERT INTO notification_attempts
           (notification_id, attempt_number, simulated_provider, http_status, response_summary, backoff_seconds)
           VALUES (?, 1, ?, 503, ?, ?)`,
          [
            ins.insertId,
            provider,
            `Simulated HTTP 503 Service Unavailable — scheduled exponential backoff (${backoffSec}s)`,
            backoffSec,
          ],
          conn
        );

        return { notificationId: ins.insertId, createdNew: true };
      }

      const httpCode = input.channel === "EMAIL" ? 202 : 200;
      const ins = await executeStatement(
        `INSERT INTO notifications
         (customer_id, recipient_address, channel, template_type, subject, message_body, related_entity_type, related_entity_ref, delivery_status, attempt_count, max_attempts, next_retry_at, last_http_code, dedupe_key, is_read, sent_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'SENT_SIMULATED', 1, 4, NULL, ?, ?, 0, NOW())`,
        [
          input.customerId ?? null,
          input.recipientAddress.trim(),
          input.channel,
          input.templateType,
          input.subject.trim(),
          prefixedBody,
          input.relatedEntityType ?? null,
          input.relatedEntityRef ?? null,
          httpCode,
          input.dedupeKey ?? null,
        ],
        conn
      );

      await executeStatement(
        `INSERT INTO notification_attempts
         (notification_id, attempt_number, simulated_provider, http_status, response_summary, backoff_seconds)
         VALUES (?, 1, ?, ?, ?, 0)`,
        [
          ins.insertId,
          provider,
          httpCode,
          `Simulated ${input.channel} log persisted in MySQL outbox (no external carrier claimed)`,
        ],
        conn
      );

      return { notificationId: ins.insertId, createdNew: true };
    });

    const notification = await this.findById(txOut.notificationId);
    if (!notification) {
      throw new Error("Failed to load dispatched notification record.");
    }
    return { notification, createdNew: txOut.createdNew };
  }

  async retryNotification(
    notificationId: number,
    options?: { simulateHttp503Again?: boolean }
  ): Promise<NotificationRecord | null> {
    await withMysqlTransaction(async (conn) => {
      const rows = await queryRows<RowDataPacket>(
        `SELECT * FROM notifications WHERE notification_id = ? FOR UPDATE`,
        [notificationId],
        conn
      );
      if (!rows.length) return;
      const row = rows[0];
      const nextAttempt = Number(row.attempt_count) + 1;
      const maxAttempts = Number(row.max_attempts || 4);
      const channel = row.channel as NotificationChannel;
      const provider = simulatedProviderForChannel(channel);

      if (options?.simulateHttp503Again) {
        const exhausted = nextAttempt >= maxAttempts;
        const backoffSec = exhausted
          ? 0
          : computeExponentialBackoffSeconds(nextAttempt);
        const nextStatus: NotificationDeliveryStatus = exhausted
          ? "FAILED"
          : "RETRYING";

        await executeStatement(
          `UPDATE notifications
           SET attempt_count = ?,
               delivery_status = ?,
               last_http_code = 503,
               next_retry_at = ${exhausted ? "NULL" : "DATE_ADD(NOW(), INTERVAL ? SECOND)"}
           WHERE notification_id = ?`,
          exhausted
            ? [nextAttempt, nextStatus, notificationId]
            : [nextAttempt, nextStatus, backoffSec, notificationId],
          conn
        );

        await executeStatement(
          `INSERT INTO notification_attempts
           (notification_id, attempt_number, simulated_provider, http_status, response_summary, backoff_seconds)
           VALUES (?, ?, ?, 503, ?, ?)`,
          [
            notificationId,
            nextAttempt,
            provider,
            exhausted
              ? `Simulated HTTP 503 on attempt #${nextAttempt} — max attempts reached (FAILED)`
              : `Simulated HTTP 503 Service Unavailable — scheduled exponential backoff (${backoffSec}s)`,
            backoffSec,
          ],
          conn
        );
        return;
      }

      const httpCode = channel === "EMAIL" ? 202 : 200;
      await executeStatement(
        `UPDATE notifications
         SET attempt_count = ?,
             delivery_status = 'SENT_SIMULATED',
             last_http_code = ?,
             next_retry_at = NULL,
             sent_at = NOW()
         WHERE notification_id = ?`,
        [nextAttempt, httpCode, notificationId],
        conn
      );

      await executeStatement(
        `INSERT INTO notification_attempts
         (notification_id, attempt_number, simulated_provider, http_status, response_summary, backoff_seconds)
         VALUES (?, ?, ?, ?, ?, 0)`,
        [
          notificationId,
          nextAttempt,
          provider,
          httpCode,
          `Simulated retry #${nextAttempt} succeeded without duplicating notification record`,
        ],
        conn
      );
    });

    return this.findById(notificationId);
  }

  async markAsRead(notificationId: number, customerId?: number): Promise<void> {
    if (customerId) {
      await executeStatement(
        `UPDATE notifications SET is_read = 1 WHERE notification_id = ? AND customer_id = ?`,
        [notificationId, customerId]
      );
    } else {
      await executeStatement(
        `UPDATE notifications SET is_read = 1 WHERE notification_id = ?`,
        [notificationId]
      );
    }
  }

  async createDocumentRecord(input: {
    ownerType: "PRE_NEED_CONTRACT" | "FUNERAL_CASE" | "CUSTOMER";
    ownerId: number;
    originalFilename: string;
    storedFilename: string;
    mimeType: string;
    sizeBytes: number;
    storageProvider: "local" | "firebase";
    uploadedBy?: number | null;
  }): Promise<DocumentRecord> {
    const res = await executeStatement(
      `INSERT INTO documents
       (owner_type, owner_id, original_filename, stored_filename, mime_type, size_bytes, storage_provider, uploaded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.ownerType,
        input.ownerId,
        input.originalFilename,
        input.storedFilename,
        input.mimeType,
        input.sizeBytes,
        input.storageProvider,
        input.uploadedBy ?? null,
      ]
    );
    const doc = await this.findDocumentById(res.insertId);
    if (!doc) throw new Error("Failed to load uploaded document record.");
    return doc;
  }

  async findDocumentById(documentId: number): Promise<DocumentRecord | null> {
    const rows = await queryRows<RowDataPacket>(
      `SELECT * FROM documents WHERE document_id = ? LIMIT 1`,
      [documentId]
    );
    return rows.length ? mapDocumentRow(rows[0]) : null;
  }

  async listDocuments(
    ownerType?: "PRE_NEED_CONTRACT" | "FUNERAL_CASE" | "CUSTOMER",
    ownerId?: number
  ): Promise<DocumentRecord[]> {
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (ownerType) {
      clauses.push("owner_type = ?");
      params.push(ownerType);
    }
    if (ownerId !== undefined) {
      clauses.push("owner_id = ?");
      params.push(ownerId);
    }
    const whereSql = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const rows = await queryRows<RowDataPacket>(
      `SELECT * FROM documents ${whereSql} ORDER BY document_id DESC`,
      params
    );
    return rows.map(mapDocumentRow);
  }
}
