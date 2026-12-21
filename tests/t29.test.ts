import { it, expect } from 'vitest';
import { db } from './fixture';
import { item } from './catalog-fixture';
import { scanLot } from '../src/server/trace';
import { inventoryLots } from '../src/server/schema';
import { eq } from 'drizzle-orm';
it('counts only valid scans and keeps owner, stock and private records out', async () => {
  const s = await item();
  expect(await scanLot(db, 'invalid')).toBeUndefined();
  const [result] = await Promise.all([scanLot(db, s.lot.id), scanLot(db, s.lot.id)]);
  expect(result?.sku).toBe(s.sku.code);
  expect(JSON.stringify(result)).not.toContain(s.owner.id);
  expect(result).not.toHaveProperty('quantity');
  expect((await db.select().from(inventoryLots).where(eq(inventoryLots.id, s.lot.id)))[0].scans).toBe(2);
});
