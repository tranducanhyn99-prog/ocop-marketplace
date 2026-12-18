import { eq } from 'drizzle-orm';
import { connectDb } from './db';
import { readinessChecks } from './schema';

export async function checkReadiness() {
  try {
    const { db, close } = connectDb();
    try {
      const [row] = await db.select().from(readinessChecks).where(eq(readinessChecks.id, 'phase-1'));
      if (row) return { ready: true as const, message: row.message };
    } finally {
      await close();
    }
  } catch {
    // Details are intentionally not returned to the public readiness endpoint.
  }
  return { ready: false as const, message: 'Dữ liệu kiểm tra chưa sẵn sàng.' };
}
