import { eq } from 'drizzle-orm';
import { connectDb } from '../src/server/db';
import { enforce } from '../src/server/enforcement';
import { closeSettlement } from '../src/server/finance';
import { inventoryLots, productSkus, users } from '../src/server/schema';
import { demoDatabaseUrl } from './demo-p0-guard';

async function prepareReports() {
  const { db, close } = connectDb(demoDatabaseUrl(process.env));
  try {
    await db.transaction(async tx => {
      const [admin] = await tx.select().from(users).where(eq(users.email, 'demo-admin@example.org'));
      const [sample] = await tx.select({ lot: inventoryLots, product: productSkus.product })
        .from(inventoryLots).innerJoin(productSkus, eq(productSkus.id, inventoryLots.sku))
        .where(eq(inventoryLots.code, 'LO-THU-HOI-A')).for('update');
      if (admin?.platform !== 'Admin' || !sample || sample.lot.isolated) {
        throw new Error('Cần reset dữ liệu demo trước khi chuẩn bị báo cáo.');
      }
      await closeSettlement(tx, new Date('2026-01-26T00:00:00Z'));
      await enforce(tx, { user: admin, active: { role: 'Admin', scope: { kind: 'platform' } } }, {
        product: sample.product, lot: sample.lot.id, severity: 'serious', measure: 'safety',
        reason: '[MÔ PHỎNG] Cách ly lô A để tổng duyệt', evidence: '[MÔ PHỎNG] Biên bản T68',
      });
    });
  } finally {
    await close();
  }
}

prepareReports().catch(error => { console.error(error); process.exitCode = 1; });
