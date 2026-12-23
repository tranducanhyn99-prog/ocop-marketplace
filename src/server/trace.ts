import { and, eq, desc, sql } from 'drizzle-orm';
import type { DB } from './account';
import { activity, inventoryLots, productSkus, productCertificates as certs } from './schema';
import { publicLot } from './inventory-lots';
import { publicSteps } from './production';
import { publicShop } from './cooperative';
import { validOcop } from './ocop';

export async function scanLot(db: DB, id: string, count = true) {
  const lot = await publicLot(db, id);
  if (!lot) return;
  const shop = await publicShop(db, lot.shopId);
  if (!shop) return;
  const steps = await publicSteps(db, id);
  const [sku] = await db
    .select({ product: productSkus.product, pack: productSkus.package })
    .from(inventoryLots)
    .innerJoin(productSkus, eq(productSkus.id, inventoryLots.sku))
    .where(eq(inventoryLots.id, id));
  const [certificate] = await db
    .select({ stars: certs.stars, expiry: certs.expiresAt })
    .from(certs)
    .where(and(eq(certs.product, sku.product), validOcop()))
    .orderBy(desc(certs.startsAt))
    .limit(1);
  if (count) await db.transaction(async tx=>{
    await tx
      .update(inventoryLots)
      .set({ scans: sql`${inventoryLots.scans}+1` })
      .where(eq(inventoryLots.id, id));
    await tx.insert(activity).values({lot:id});
  });
  return {
    ...lot,
    shop: shop.name,
    region: steps[0]?.region || shop.region,
    pack: sku.pack,
    steps,
    certificate,
  };
}
