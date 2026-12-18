import { connectDb } from '../src/server/db';
import { readinessChecks } from '../src/server/schema';
import { loadDatabaseEnv } from './database-env';
import { readinessFixture } from './readiness-fixture';

async function main() {
  loadDatabaseEnv();
  const { db, close } = connectDb();
  try {
    await db.insert(readinessChecks).values(readinessFixture).onConflictDoNothing();
  } finally {
    await close();
  }
}

main().catch(() => {
  console.error('Không thể seed bản ghi kiểm tra. Kiểm tra cấu hình và migration.');
  process.exitCode = 1;
});
