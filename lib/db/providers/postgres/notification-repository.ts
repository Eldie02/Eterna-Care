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
  toIsoStr,
  toNullableIsoStr,
  withPgTransaction,
  type PgRow,
} from "./pg-pool";

// shortcut: simulated SMS/Email dispatches persist in PostgreSQL outbox without external carrier HTTP calls, upgrade to live Semaphore/SendGrid APIs when production credentials are configured.
function simulatedProviderForChannel(channel: NotificationChannel): string {
  if (channel === "SMS") return "semaphore_sms_sim";
  if (channel === "EMAIL") return "sendgrid_mail_sim";
  return "eternacare_inapp";
}

function computeExponentialBackoffSeconds(attemptNumber: number): number {
  // TC-10 exponential backoff schedule: 30s -> 120s -> 480s -> 1920s
  return 30 * Math.pow(4, Math.max(0, attemptNumber - 1));
}

function mapDocumentRow(r: PgRow): DocumentRecord {
  return {
    documentId: Number(r.document_id),
    ownerType: r.owner_type as DocumentRecord["ownerType"],
    ownerId: Number(r.owner_id),
    originalFilename: String(r.original_filename),
    storedFilename: String(r.stored_filename),
    mimeType: String(r.mime_type),
    sizeBytes: Number(r.size_bytes),
    storageProvider: r.storage_provider as DocumentRecord["storageProvider"],
    createdAt: toIsoStr(r.created_at),
  };
}

function mapNotificationRow(
  r: PgRow,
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
    nextRetryAt: toNullableIsoStr(r.next_retry_at),
    lastHttpCode:
      r.last_http_code !== null && r.last_http_code !== undefined
        ? Number(r.last_http_code)
        : null,
    isRead: Boolean(r.is_read),
    sentAt: toNullableIsoStr(r.sent_at),
    createdAt: toIsoStr(r.created_at),
    attempts,
  };
}

export class PostgresNotificationRepository implements NotificationRepository {
  private async loadAttemptsMap(
    notificationIds: number[]
  ): Promise<Map<number, NotificationAttemptRecord[]>> {
    const map = new Map<number, NotificationAttemptRecord[]>();
    if (!notificationIds.length) return map;
    const rows = await queryRows(
      `SELECT * FROM notification_attempts
       WHERE notification_id = ANY($1::int[])
       ORDER BY attempt_number ASC`,
      [notificationIds]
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
        attemptedAt: toIsoStr(r.attempted_at),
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
      params.push(filters.customerId);
      clauses.push(`n.customer_id = $${params.length}`);
    }
    if (filters?.status) {
      params.push(filters.status);
      clauses.push(`n.delivery_status = $${params.length}`);
    }

    const whereSql = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const rows = await queryRows(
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
    const rows = await queryRows(
      `SELECT n.*, cu.full_name AS customer_name
       FROM notifications n
       LEFT JOIN customers cu ON cu.customer_id = n.customer_id
       WHERE n.notification_id = $1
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
    const txOut = await withPgTransaction(async (client) => {
      if (input.dedupeKey) {
        const existing = await queryRows(
          `SELECT notification_id FROM notifications WHERE dedupe_key = $1 LIMIT 1 FOR UPDATE`,
          [input.dedupeKey],
          client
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
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'RETRYING', 1, 4, NOW() + ($9::int * INTERVAL '1 second'), 503, $10, FALSE, NULL)
           RETURNING notification_id`,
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
          client
        );
        const notificationId = Number(ins.rows[0].notification_id);

        await executeStatement(
          `INSERT INTO notification_attempts
           (notification_id, attempt_number, simulated_provider, http_status, response_summary, backoff_seconds)
           VALUES ($1, 1, $2, 503, $3, $4)`,
          [
            notificationId,
            provider,
            `Simulated HTTP 503 Service Unavailable — scheduled exponential backoff (${backoffSec}s)`,
            backoffSec,
          ],
          client
        );

        return { notificationId, createdNew: true };
      }

      const httpCode = input.channel === "EMAIL" ? 202 : 200;
      const ins = await executeStatement(
        `INSERT INTO notifications
         (customer_id, recipient_address, channel, template_type, subject, message_body, related_entity_type, related_entity_ref, delivery_status, attempt_count, max_attempts, next_retry_at, last_http_code, dedupe_key, is_read, sent_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'SENT_SIMULATED', 1, 4, NULL, $9, $10, FALSE, NOW())
         RETURNING notification_id`,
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
        client
      );
      const notificationId = Number(ins.rows[0].notification_id);

      await executeStatement(
        `INSERT INTO notification_attempts
         (notification_id, attempt_number, simulated_provider, http_status, response_summary, backoff_seconds)
         VALUES ($1, 1, $2, $3, $4, 0)`,
        [
          notificationId,
          provider,
          httpCode,
          `Simulated ${input.channel} log persisted in PostgreSQL outbox (no external carrier claimed)`,
        ],
        client
      );

      return { notificationId, createdNew: true };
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
    await withPgTransaction(async (client) => {
      const rows = await queryRows(
        `SELECT * FROM notifications WHERE notification_id = $1 FOR UPDATE`,
        [notificationId],
        client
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
          exhausted
            ? `UPDATE notifications
               SET attempt_count = $1,
                   delivery_status = $2,
                   last_http_code = 503,
                   next_retry_at = NULL
               WHERE notification_id = $3`
            : `UPDATE notifications
               SET attempt_count = $1,
                   delivery_status = $2,
                   last_http_code = 503,
                   next_retry_at = NOW() + ($3::int * INTERVAL '1 second')
               WHERE notification_id = $4`,
          exhausted
            ? [nextAttempt, nextStatus, notificationId]
            : [nextAttempt, nextStatus, backoffSec, notificationId],
          client
        );

        await executeStatement(
          `INSERT INTO notification_attempts
           (notification_id, attempt_number, simulated_provider, http_status, response_summary, backoff_seconds)
           VALUES ($1, $2, $3, 503, $4, $5)`,
          [
            notificationId,
            nextAttempt,
            provider,
            exhausted
              ? `Simulated HTTP 503 on attempt #${nextAttempt} — max attempts reached (FAILED)`
              : `Simulated HTTP 503 Service Unavailable — scheduled exponential backoff (${backoffSec}s)`,
            backoffSec,
          ],
          client
        );
        return;
      }

      const httpCode = channel === "EMAIL" ? 202 : 200;
      await executeStatement(
        `UPDATE notifications
         SET attempt_count = $1,
             delivery_status = 'SENT_SIMULATED',
             last_http_code = $2,
             next_retry_at = NULL,
             sent_at = NOW()
         WHERE notification_id = $3`,
        [nextAttempt, httpCode, notificationId],
        client
      );

      await executeStatement(
        `INSERT INTO notification_attempts
         (notification_id, attempt_number, simulated_provider, http_status, response_summary, backoff_seconds)
         VALUES ($1, $2, $3, $4, $5, 0)`,
        [
          notificationId,
          nextAttempt,
          provider,
          httpCode,
          `Simulated retry #${nextAttempt} succeeded without duplicating notification record`,
        ],
        client
      );
    });

    return this.findById(notificationId);
  }

  async markAsRead(notificationId: number, customerId?: number): Promise<void> {
    if (customerId) {
      await executeStatement(
        `UPDATE notifications SET is_read = TRUE WHERE notification_id = $1 AND customer_id = $2`,
        [notificationId, customerId]
      );
    } else {
      await executeStatement(
        `UPDATE notifications SET is_read = TRUE WHERE notification_id = $1`,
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
    storageProvider: "local" | "supabase" | "firebase";
    uploadedBy?: number | null;
  }): Promise<DocumentRecord> {
    const res = await executeStatement(
      `INSERT INTO documents
       (owner_type, owner_id, original_filename, stored_filename, mime_type, size_bytes, storage_provider, uploaded_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING document_id`,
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
    const doc = await this.findDocumentById(Number(res.rows[0].document_id));
    if (!doc) throw new Error("Failed to load uploaded document record.");
    return doc;
  }

  async findDocumentById(documentId: number): Promise<DocumentRecord | null> {
    const rows = await queryRows(
      `SELECT * FROM documents WHERE document_id = $1 LIMIT 1`,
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
      params.push(ownerType);
      clauses.push(`owner_type = $${params.length}`);
    }
    if (ownerId !== undefined) {
      params.push(ownerId);
      clauses.push(`owner_id = $${params.length}`);
    }
    const whereSql = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const rows = await queryRows(
      `SELECT * FROM documents ${whereSql} ORDER BY document_id DESC`,
      params
    );
    return rows.map(mapDocumentRow);
  }
}
