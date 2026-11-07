import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { db, sql } from './client';

async function main() {
  // Railway runs this as the pre-deploy command; migrations live in apps/api/drizzle.
  await migrate(db, { migrationsFolder: './drizzle' });
  await sql.end();
}

main().catch((error: unknown) => {
  console.error('Migration failed', error);
  process.exit(1);
});
