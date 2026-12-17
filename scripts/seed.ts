import { config } from 'dotenv';
import { connectDb } from '../src/server/db';
import { readinessChecks } from '../src/server/schema';
import { readinessFixture } from './readiness-fixture';

config({ path: '.env.local', quiet: true });

async function main() {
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
