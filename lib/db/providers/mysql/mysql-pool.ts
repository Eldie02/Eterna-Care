import mysql, {
  type Pool,
  type PoolConnection,
  type ResultSetHeader,
  type RowDataPacket,
} from "mysql2/promise";

declare global {
  var __eternaCareMysqlPool: Pool | undefined;
}

export function getMysqlPool(): Pool {
  if (!globalThis.__eternaCareMysqlPool) {
    const host = process.env.MYSQL_HOST || "127.0.0.1";
    const port = Number(process.env.MYSQL_PORT || 3306);
    const user = process.env.MYSQL_USER || "root";
    const password = process.env.MYSQL_PASSWORD ?? "";
    const database = process.env.MYSQL_DATABASE || "eterna_care";
    const connectionLimit = Number(process.env.MYSQL_CONNECTION_LIMIT || 10);

    globalThis.__eternaCareMysqlPool = mysql.createPool({
      host,
      port,
      user,
      password,
      database,
      waitForConnections: true,
      connectionLimit,
      queueLimit: 0,
      timezone: "+08:00",
      dateStrings: true,
      decimalNumbers: true,
    });
  }
  return globalThis.__eternaCareMysqlPool;
}

export type QueryExecutor = Pool | PoolConnection;

export async function queryRows<T extends RowDataPacket>(
  sql: string,
  params: readonly unknown[] = [],
  executor: QueryExecutor = getMysqlPool()
): Promise<T[]> {
  const [rows] = await executor.execute<T[]>(sql, [...params] as never);
  return rows;
}

export async function executeStatement(
  sql: string,
  params: readonly unknown[] = [],
  executor: QueryExecutor = getMysqlPool()
): Promise<ResultSetHeader> {
  const [result] = await executor.execute<ResultSetHeader>(sql, [...params] as never);
  return result;
}

export async function withMysqlTransaction<T>(
  fn: (conn: PoolConnection) => Promise<T>
): Promise<T> {
  const pool = getMysqlPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
