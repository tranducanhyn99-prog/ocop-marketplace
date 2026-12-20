import { sql } from 'drizzle-orm';
import { connectDb } from '../src/server/db';
import { readinessChecks } from '../src/server/schema';
import { readinessFixture } from './readiness-fixture';

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (process.env.APP_ENV !== 'demo' || process.env.POSTGRES_DB !== 'mienviet_demo' || !databaseUrl) {
    throw new Error('Cần cấu hình demo và cơ sở dữ liệu mienviet_demo.');
  }
  const url = new URL(databaseUrl);
  if (url.hostname !== '127.0.0.1' || url.port !== '55434' || url.pathname !== '/mienviet_demo') {
    throw new Error('Chỉ reset được PostgreSQL demo cục bộ tại cổng 55434.');
  }

  const { db, close } = connectDb(databaseUrl);
  try {
    await db.transaction(async (tx) => {
      const { rows } = await tx.execute<{ name: string }>(sql`select current_database() as name`);
      if (rows[0]?.name !== 'mienviet_demo') throw new Error('Máy chủ không dùng DB demo.');
      // Phase 1 only: reset the single fixture table, not the schema or migrations.
      await tx.delete(readinessChecks);
      await tx.insert(readinessChecks).values(readinessFixture);
    });
    console.log('Đã khôi phục dữ liệu demo Phase 1.');
  } finally {
    await close();
  }
}

main().catch(() => {
  console.error('Không thể reset demo. Kiểm tra môi trường demo, URL PostgreSQL cục bộ và migration.');
  process.exitCode = 1;
});
