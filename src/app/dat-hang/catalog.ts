'use server';
import { and, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { database } from '../../server/account';
import { products, shops, applications, productSkus } from '../../server/schema';
import { publicProductPredicate } from '../../server/catalog-search';
import { checkoutLotBalances } from '../../server/checkout';
import { planLots } from '../../server/lot-planning';
export async function cartCatalog(ids: string[]) {
  const parsed = z.array(z.uuid()).max(30).safeParse(ids);
  if (!parsed.success || !ids.length) return [];
  const db = database();
  const rows = await db
    .select({
      sku: productSkus.id,
      pack: productSkus.package,
      price: productSkus.price,
      shop: shops.id,
      profile: applications.profile,
      content: products.published,
    })
    .from(productSkus)
    .innerJoin(products, eq(products.id, productSkus.product))
    .innerJoin(shops, eq(products.shop, shops.id))
    .innerJoin(applications, eq(shops.application, applications.id))
    .where(and(inArray(productSkus.id, ids), publicProductPredicate()));
  const lots = await checkoutLotBalances(db, rows.map(row => row.sku));
  const now = new Date();
  return rows.map(r => ({
      sku: r.sku,
      shop: r.shop,
      store: r.profile.name,
      name: r.content!.name + ' · ' + r.pack,
      price: r.price,
      available: planLots(lots.filter(lot => lot.sku === r.sku), 1, now).available,
  }));
}
