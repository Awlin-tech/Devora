import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';
import { createMockDb } from './mockDb.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

const isPostgresConfigured = Boolean(
  process.env.SQL_HOST && process.env.SQL_USER && process.env.SQL_DB_NAME
);

export const createPool = () => {
  if (!isPostgresConfigured) {
    return null;
  }
  if (!global._postgresPool) {
    global._postgresPool = new Pool({
      host: process.env.SQL_HOST,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      max: 10,
      connectionTimeoutMillis: 15000,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();

let db: NodePgDatabase<typeof schema>;
if (pool) {
  db = drizzle(pool, { schema });
} else {
  console.warn('[AI Studio] PostgreSQL not configured — using in-memory Devora database store');
  db = createMockDb(schema) as unknown as NodePgDatabase<typeof schema>;
}

export { db };
