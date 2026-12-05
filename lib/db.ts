import { Pool, type QueryResult, type QueryResultRow } from 'pg';

let poolInstance: Pool | null = null;

function isLocalhostUrl(connectionString: string): boolean {
  try {
    const parsed = new URL(connectionString);
    return (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '::1'
    );
  } catch {
    return false;
  }
}

function resolveSslConfig(connectionString: string): boolean | { rejectUnauthorized: boolean } {
  if (process.env.DB_SSL === 'disable') {
    return false;
  }
  if (isLocalhostUrl(connectionString) && process.env.DB_SSL !== 'require') {
    return false;
  }
  // Supabase Pooler / managed Postgres uses TLS; rejectUnauthorized: false avoids
  // self-signed/intermediate CA issues in serverless environments while keeping TLS encryption.
  return { rejectUnauthorized: false };
}

/**
 * Returns a module-scoped PostgreSQL Pool configured for Vercel serverless functions.
 * Warm invocations reuse the same pool; pool size is kept small to respect Supabase limits.
 */
export function getPool(): Pool {
  if (poolInstance) {
    return poolInstance;
  }

  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is not configured');
  }

  poolInstance = new Pool({
    connectionString,
    ssl: resolveSslConfig(connectionString),
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 5_000,
  });

  return poolInstance;
}

/**
 * Executes a parameterized SQL query against the PostgreSQL pool.
 */
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  const pool = getPool();
  return pool.query<T>(text, params);
}

/**
 * Verifies live database connectivity for health checks.
 */
export async function checkDatabaseHealth(): Promise<void> {
  await query('SELECT 1 AS ok');
}

/**
 * Resets the cached pool instance (intended for tests).
 */
export async function closePool(): Promise<void> {
  if (poolInstance) {
    await poolInstance.end();
    poolInstance = null;
  }
}
