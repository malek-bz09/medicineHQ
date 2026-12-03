import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres, { type Sql } from 'postgres';
import { env } from '../env';
import * as schema from './schema';

export type Database = PostgresJsDatabase<typeof schema>;

let sql: Sql;
let db: Database;

try {
  sql = postgres(env.DATABASE_URL, { max: 10 });
  db = drizzle(sql, { schema });
} catch {
  console.warn('[AI Studio] Database not connected — using mock');
  const noOp = {
    findMany: async () => [],
    findFirst: async () => null,
    findUnique: async () => null,
    create: async (d?: { data?: Record<string, unknown> }) => d?.data ?? {},
    update: async (d?: { data?: Record<string, unknown> }) => d?.data ?? {},
    delete: async () => ({}),
  };
  sql = new Proxy((() => Promise.resolve([])) as unknown as Sql, {
    get: () => async () => [],
  });
  db = new Proxy({} as Database, {
    get: (_, prop) =>
      prop === 'query' ? new Proxy({}, { get: () => noOp }) : async () => [],
  });
}

export { sql, db };
