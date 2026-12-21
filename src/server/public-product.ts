import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import type { DB } from './account';
import { publicProductPredicate } from './catalog-search';
import { validOcop } from './ocop';
import { applications, productCertificates, products, productSkus, shops } from './schema';

export async function publicProduct(db: DB, id: string) {
  if (!z.uuid().safeParse(id).success) return;
  const [row] = await db.select({ content: products.published, shop: products.shop }).from(products)
    .innerJoin(shops, eq(products.shop, shops.id)).innerJoin(applications, eq(shops.application, applications.id))
    .where(and(eq(products.id, id), publicProductPredicate()));
  if (!row?.content) return;
  const skus = await db.select({ id: productSkus.id,shop:productSkus.shop,photo:productSkus.photo, code: productSkus.code, price: productSkus.price, package: productSkus.package, grams: productSkus.grams })
    .from(productSkus).where(eq(productSkus.product, id));
  const [ocop] = await db.select({ stars: productCertificates.stars, expiresAt: productCertificates.expiresAt }).from(productCertificates)
    .where(and(eq(productCertificates.product, id), validOcop())).orderBy(desc(productCertificates.startsAt), desc(productCertificates.id)).limit(1);
  return { ...row, content: row.content, skus, ocop };
}
