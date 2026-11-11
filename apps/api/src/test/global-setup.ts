import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

/**
 * Database tests run only when TEST_DATABASE_URL is set (CI sets it; locally
 * point it at a disposable database). The schema is rebuilt from the committed
 * migrations before every run, so tests start from an empty, migrated database.
 */
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    console.warn('TEST_DATABASE_URL not set: database tests are skipped.');
    return;
  }
  const client = postgres(url, { max: 1, onnotice: () => {} });
  await client.unsafe(
    'drop schema if exists public cascade; drop schema if exists drizzle cascade; create schema public;',
  );
  await migrate(drizzle(client), { migrationsFolder: './drizzle' });
  await client.end();
}
