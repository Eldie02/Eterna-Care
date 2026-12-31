import {
  Pool,
  types,
  type PoolClient,
  type PoolConfig,
  type QueryResultRow,
} from "pg";

export type PgRow = Record<string, unknown>;
export type PgQueryExecutor = Pool | PoolClient;

declare global {
  var __eternaCarePgPool: Pool | undefined;
  var __eternaCarePgTypesConfigured: boolean | undefined;
}

function configurePgTypes(): void {
  if (globalThis.__eternaCarePgTypesConfigured) return;
  // Parse NUMERIC(12,2) and INT8/BIGINT (including COUNT(*)) as JS numbers; keep DATE as YYYY-MM-DD strings.
  types.setTypeParser(1700, (val: string) => Number(val));
  types.setTypeParser(20, (val: string) => Number(val));
  types.setTypeParser(1082, (val: string) => val);
  globalThis.__eternaCarePgTypesConfigured = true;
}

export function buildPgPoolConfig(databaseUrl: string): PoolConfig {
  const parsed = new URL(databaseUrl);
  const isLocal =
    parsed.hostname === "localhost" ||
    parsed.hostname === "127.0.0.1" ||
    parsed.hostname === "::1";

  if (!isLocal) {
    // Strip sslmode query param so pg-connection-string does not override rejectUnauthorized: false on Supabase poolers.
    parsed.searchParams.delete("sslmode");
  }

  return {
    connectionString: parsed.toString(),
    max: Number(process.env.PG_CONNECTION_LIMIT || 10),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 15_000,
    ssl: isLocal ? false : { rejectUnauthorized: false },
  };
}

export function getPgPool(): Pool {
  configurePgTypes();
  if (!globalThis.__eternaCarePgPool) {
    const databaseUrl = process.env.DATABASE_URL?.trim();
    if (!databaseUrl) {
      throw new Error(
        "DATABASE_URL is required when DATABASE_PROVIDER=supabase (or postgres). Set your Supabase Pooler URI in .env.local."
      );
    }
    globalThis.__eternaCarePgPool = new Pool(buildPgPoolConfig(databaseUrl));
  }
  return globalThis.__eternaCarePgPool;
}

export function toIsoStr(val: unknown): string {
  if (val instanceof Date) return val.toISOString();
  return String(val ?? "");
}

export function toNullableIsoStr(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  if (val instanceof Date) return val.toISOString();
  const str = String(val);
  return str.length ? str : null;
}

export async function queryRows<T extends QueryResultRow = PgRow>(
  sql: string,
  params: readonly unknown[] = [],
  executor: PgQueryExecutor = getPgPool()
): Promise<T[]> {
  const res = await executor.query<T>(sql, [...params]);
  return res.rows;
}

export async function executeStatement<T extends QueryResultRow = PgRow>(
  sql: string,
  params: readonly unknown[] = [],
  executor: PgQueryExecutor = getPgPool()
): Promise<{ rowCount: number; rows: T[] }> {
  const res = await executor.query<T>(sql, [...params]);
  return { rowCount: res.rowCount ?? 0, rows: res.rows };
}

export async function withPgTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const pool = getPgPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
