import type { RowDataPacket } from "mysql2/promise";
import type {
  AuditLogRepository,
  UserRepository,
  UserWithCredentials,
} from "@/lib/db/interfaces/repositories";
import type {
  ActorCode,
  AuditLogRecord,
  RoleRecord,
  UserRecord,
  WebhookEventRecord,
} from "@/types/domain";
import { executeStatement, queryRows } from "./mysql-pool";

function parsePermissions(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function mapUserRow(row: RowDataPacket): UserRecord {
  return {
    userId: Number(row.user_id),
    roleId: Number(row.role_id),
    actorCode: row.actor_code as ActorCode,
    roleName: String(row.role_name),
    permissions: parsePermissions(row.permissions_json),
    fullName: String(row.full_name),
    email: String(row.email),
    firebaseUid: row.firebase_uid ? String(row.firebase_uid) : null,
    mobileNo: row.mobile_no ? String(row.mobile_no) : null,
    isActive: Boolean(row.is_active),
    lastLoginAt: row.last_login_at ? String(row.last_login_at) : null,
    createdAt: String(row.created_at),
  };
}

export class MySQLUserRepository implements UserRepository {
  async listRoles(): Promise<RoleRecord[]> {
    const rows = await queryRows<RowDataPacket>(
      `SELECT role_id, actor_code, role_name, description, permissions_json
       FROM roles
       ORDER BY actor_code ASC`
    );
    return rows.map((r) => ({
      roleId: Number(r.role_id),
      actorCode: r.actor_code as ActorCode,
      roleName: String(r.role_name),
      description: String(r.description),
      permissions: parsePermissions(r.permissions_json),
    }));
  }

  async updateRolePermissions(
    roleId: number,
    permissions: string[]
  ): Promise<RoleRecord | null> {
    await executeStatement(
      `UPDATE roles SET permissions_json = ? WHERE role_id = ?`,
      [JSON.stringify(permissions), roleId]
    );
    const roles = await this.listRoles();
    return roles.find((r) => r.roleId === roleId) ?? null;
  }

  async listUsers(): Promise<UserRecord[]> {
    const rows = await queryRows<RowDataPacket>(
      `SELECT u.*, r.actor_code, r.role_name, r.permissions_json
       FROM users u
       INNER JOIN roles r ON r.role_id = u.role_id
       ORDER BY u.user_id ASC`
    );
    return rows.map(mapUserRow);
  }

  async findByEmailWithCredentials(
    email: string
  ): Promise<UserWithCredentials | null> {
    const rows = await queryRows<RowDataPacket>(
      `SELECT u.*, r.actor_code, r.role_name, r.permissions_json
       FROM users u
       INNER JOIN roles r ON r.role_id = u.role_id
       WHERE LOWER(u.email) = LOWER(?)
       LIMIT 1`,
      [email.trim()]
    );
    if (rows.length === 0) return null;
    const row = rows[0];
    return {
      ...mapUserRow(row),
      passwordHash: String(row.password_hash),
      failedLoginCount: Number(row.failed_login_count || 0),
      lockedUntil: row.locked_until ? String(row.locked_until) : null,
    };
  }

  async findByFirebaseUid(
    firebaseUid: string
  ): Promise<UserWithCredentials | null> {
    const rows = await queryRows<RowDataPacket>(
      `SELECT u.*, r.actor_code, r.role_name, r.permissions_json
       FROM users u
       INNER JOIN roles r ON r.role_id = u.role_id
       WHERE u.firebase_uid = ?
       LIMIT 1`,
      [firebaseUid.trim()]
    );
    if (rows.length === 0) return null;
    const row = rows[0];
    return {
      ...mapUserRow(row),
      passwordHash: String(row.password_hash),
      failedLoginCount: Number(row.failed_login_count || 0),
      lockedUntil: row.locked_until ? String(row.locked_until) : null,
    };
  }

  async linkFirebaseUid(
    userId: number,
    firebaseUid: string
  ): Promise<UserRecord | null> {
    await executeStatement(
      `UPDATE users SET firebase_uid = ? WHERE user_id = ?`,
      [firebaseUid.trim(), userId]
    );
    return this.findById(userId);
  }

  async findById(userId: number): Promise<UserRecord | null> {
    const rows = await queryRows<RowDataPacket>(
      `SELECT u.*, r.actor_code, r.role_name, r.permissions_json
       FROM users u
       INNER JOIN roles r ON r.role_id = u.role_id
       WHERE u.user_id = ?
       LIMIT 1`,
      [userId]
    );
    return rows.length ? mapUserRow(rows[0]) : null;
  }

  async createUser(input: {
    actorCode: ActorCode;
    fullName: string;
    email: string;
    mobileNo?: string | null;
    passwordHash: string;
    firebaseUid?: string | null;
  }): Promise<UserRecord> {
    const roleRows = await queryRows<RowDataPacket>(
      `SELECT role_id FROM roles WHERE actor_code = ? LIMIT 1`,
      [input.actorCode]
    );
    if (!roleRows.length) {
      throw new Error(`Role not found for actorCode ${input.actorCode}`);
    }
    const roleId = Number(roleRows[0].role_id);
    const res = await executeStatement(
      `INSERT INTO users (role_id, full_name, email, mobile_no, password_hash, firebase_uid, is_active)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [
        roleId,
        input.fullName.trim(),
        input.email.trim().toLowerCase(),
        input.mobileNo?.trim() || null,
        input.passwordHash,
        input.firebaseUid?.trim() || null,
      ]
    );
    const created = await this.findById(res.insertId);
    if (!created) throw new Error("Failed to load newly created user");
    return created;
  }

  async setUserActiveStatus(
    userId: number,
    isActive: boolean
  ): Promise<UserRecord | null> {
    await executeStatement(`UPDATE users SET is_active = ? WHERE user_id = ?`, [
      isActive ? 1 : 0,
      userId,
    ]);
    if (!isActive) {
      await this.revokeAllUserSessions(userId);
    }
    return this.findById(userId);
  }

  async updateUserRole(
    userId: number,
    actorCode: ActorCode
  ): Promise<UserRecord | null> {
    const roleRows = await queryRows<RowDataPacket>(
      `SELECT role_id FROM roles WHERE actor_code = ? LIMIT 1`,
      [actorCode]
    );
    if (!roleRows.length) return null;
    await executeStatement(`UPDATE users SET role_id = ? WHERE user_id = ?`, [
      Number(roleRows[0].role_id),
      userId,
    ]);
    return this.findById(userId);
  }

  async recordLoginFailure(
    userId: number,
    lockMinutesIfThreshold: number
  ): Promise<void> {
    await executeStatement(
      `UPDATE users
       SET failed_login_count = failed_login_count + 1,
           locked_until = CASE
             WHEN failed_login_count + 1 >= 5
             THEN DATE_ADD(NOW(), INTERVAL ? MINUTE)
             ELSE locked_until
           END
       WHERE user_id = ?`,
      [lockMinutesIfThreshold, userId]
    );
  }

  async recordLoginSuccess(userId: number): Promise<void> {
    await executeStatement(
      `UPDATE users
       SET failed_login_count = 0,
           locked_until = NULL,
           last_login_at = NOW()
       WHERE user_id = ?`,
      [userId]
    );
  }

  async createSession(input: {
    sessionId: string;
    userId: number;
    ipAddress: string;
    userAgent: string;
    expiresAt: Date;
  }): Promise<void> {
    const expIso = input.expiresAt
      .toISOString()
      .slice(0, 19)
      .replace("T", " ");
    await executeStatement(
      `INSERT INTO user_sessions (session_id, user_id, ip_address, user_agent, expires_at)
       VALUES (?, ?, ?, ?, ?)`,
      [
        input.sessionId,
        input.userId,
        input.ipAddress.slice(0, 45),
        input.userAgent.slice(0, 255),
        expIso,
      ]
    );
  }

  async findActiveSession(sessionId: string): Promise<{
    sessionId: string;
    user: UserRecord;
    customerId: number | null;
    expiresAt: string;
  } | null> {
    const rows = await queryRows<RowDataPacket>(
      `SELECT s.session_id, s.expires_at,
              u.*, r.actor_code, r.role_name, r.permissions_json,
              c.customer_id
       FROM user_sessions s
       INNER JOIN users u ON u.user_id = s.user_id
       INNER JOIN roles r ON r.role_id = u.role_id
       LEFT JOIN customers c ON c.user_id = u.user_id
       WHERE s.session_id = ?
         AND s.revoked_at IS NULL
         AND s.expires_at > NOW()
         AND u.is_active = 1
       LIMIT 1`,
      [sessionId]
    );
    if (!rows.length) return null;
    const row = rows[0];
    return {
      sessionId: String(row.session_id),
      user: mapUserRow(row),
      customerId: row.customer_id ? Number(row.customer_id) : null,
      expiresAt: String(row.expires_at),
    };
  }

  async revokeSession(sessionId: string): Promise<void> {
    await executeStatement(
      `UPDATE user_sessions SET revoked_at = NOW() WHERE session_id = ?`,
      [sessionId]
    );
  }

  async revokeAllUserSessions(userId: number): Promise<void> {
    await executeStatement(
      `UPDATE user_sessions SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL`,
      [userId]
    );
  }
}

export class MySQLAuditLogRepository implements AuditLogRepository {
  async listAuditLogs(filters?: {
    search?: string;
    actorCode?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
  }): Promise<AuditLogRecord[]> {
    const clauses: string[] = [];
    const params: unknown[] = [];

    if (filters?.actorCode) {
      clauses.push("actor_code = ?");
      params.push(filters.actorCode);
    }
    if (filters?.startDate) {
      clauses.push("DATE(created_at) >= ?");
      params.push(filters.startDate);
    }
    if (filters?.endDate) {
      clauses.push("DATE(created_at) <= ?");
      params.push(filters.endDate);
    }
    if (filters?.search) {
      clauses.push(
        "(actor_name LIKE ? OR action_code LIKE ? OR entity_table LIKE ? OR entity_ref LIKE ?)"
      );
      const q = `%${filters.search.trim()}%`;
      params.push(q, q, q, q);
    }

    const whereSql = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const limit = Math.min(Math.max(Number(filters?.limit || 150), 1), 500);
    const rows = await queryRows<RowDataPacket>(
      `SELECT * FROM audit_logs ${whereSql} ORDER BY log_id DESC LIMIT ${limit}`,
      params
    );
    return rows.map((r) => ({
      logId: Number(r.log_id),
      userId: r.user_id ? Number(r.user_id) : null,
      actorName: String(r.actor_name),
      actorCode: String(r.actor_code),
      actionCode: String(r.action_code),
      entityTable: String(r.entity_table),
      entityRef: String(r.entity_ref),
      detailsJson: r.details_json ? String(r.details_json) : null,
      ipAddress: String(r.ip_address),
      createdAt: String(r.created_at),
    }));
  }

  async appendAuditLog(input: {
    userId?: number | null;
    actorName: string;
    actorCode: string;
    actionCode: string;
    entityTable: string;
    entityRef: string;
    details?: Record<string, unknown> | null;
    ipAddress?: string;
  }): Promise<AuditLogRecord> {
    const detailsJson = input.details ? JSON.stringify(input.details) : null;
    const res = await executeStatement(
      `INSERT INTO audit_logs
       (user_id, actor_name, actor_code, action_code, entity_table, entity_ref, details_json, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.userId ?? null,
        input.actorName,
        input.actorCode,
        input.actionCode,
        input.entityTable,
        input.entityRef,
        detailsJson,
        input.ipAddress || "127.0.0.1",
      ]
    );
    const rows = await queryRows<RowDataPacket>(
      `SELECT * FROM audit_logs WHERE log_id = ? LIMIT 1`,
      [res.insertId]
    );
    const r = rows[0];
    return {
      logId: Number(r.log_id),
      userId: r.user_id ? Number(r.user_id) : null,
      actorName: String(r.actor_name),
      actorCode: String(r.actor_code),
      actionCode: String(r.action_code),
      entityTable: String(r.entity_table),
      entityRef: String(r.entity_ref),
      detailsJson: r.details_json ? String(r.details_json) : null,
      ipAddress: String(r.ip_address),
      createdAt: String(r.created_at),
    };
  }

  async listWebhookEvents(limit = 50): Promise<WebhookEventRecord[]> {
    const safeLimit = Math.min(Math.max(Number(limit), 1), 200);
    const rows = await queryRows<RowDataPacket>(
      `SELECT * FROM webhook_events ORDER BY webhook_id DESC LIMIT ${safeLimit}`
    );
    return rows.map((r) => ({
      webhookId: Number(r.webhook_id),
      provider: String(r.provider),
      eventType: String(r.event_type),
      externalEventId: String(r.external_event_id),
      signatureHeader: String(r.signature_header),
      hmacValid: Boolean(r.hmac_valid),
      httpStatusReturned: Number(r.http_status_returned),
      payloadJson: String(r.payload_json),
      ipAddress: String(r.ip_address),
      receivedAt: String(r.received_at),
    }));
  }

  async recordWebhookEvent(input: {
    provider: string;
    eventType: string;
    externalEventId: string;
    signatureHeader: string;
    hmacValid: boolean;
    httpStatusReturned: number;
    payloadJson: string;
    ipAddress: string;
  }): Promise<WebhookEventRecord> {
    const res = await executeStatement(
      `INSERT INTO webhook_events
       (provider, event_type, external_event_id, signature_header, hmac_valid, http_status_returned, payload_json, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.provider,
        input.eventType,
        input.externalEventId,
        input.signatureHeader.slice(0, 255),
        input.hmacValid ? 1 : 0,
        input.httpStatusReturned,
        input.payloadJson,
        input.ipAddress || "127.0.0.1",
      ]
    );
    const rows = await queryRows<RowDataPacket>(
      `SELECT * FROM webhook_events WHERE webhook_id = ? LIMIT 1`,
      [res.insertId]
    );
    const r = rows[0];
    return {
      webhookId: Number(r.webhook_id),
      provider: String(r.provider),
      eventType: String(r.event_type),
      externalEventId: String(r.external_event_id),
      signatureHeader: String(r.signature_header),
      hmacValid: Boolean(r.hmac_valid),
      httpStatusReturned: Number(r.http_status_returned),
      payloadJson: String(r.payload_json),
      ipAddress: String(r.ip_address),
      receivedAt: String(r.received_at),
    };
  }
}
