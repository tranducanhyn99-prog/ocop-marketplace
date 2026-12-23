import { and, asc, desc, eq, sql, type SQL } from 'drizzle-orm';
import { z } from 'zod';
import type { DB } from './account';
import { publicProductPredicate } from './catalog-search';
import { validOcop } from './ocop';
import { applications, productCertificates, products, productSkus, shops } from './schema';

const publicSku = { id: productSkus.id, code: productSkus.code, price: productSkus.price, package: productSkus.package, grams: productSkus.grams };

function latestValidOcop(db: DB, forProduct: SQL) {
  return db.select({ stars: productCertificates.stars, expiresAt: productCertificates.expiresAt }).from(productCertificates)
    .where(and(forProduct, validOcop())).orderBy(desc(productCertificates.startsAt), desc(productCertificates.id)).limit(1);
}

export async function publicProduct(db: DB, id: string) {
  if (!z.uuid().safeParse(id).success) return;
  const [row] = await db.select({ content: products.published, shop: products.shop }).from(products)
    .innerJoin(shops, eq(products.shop, shops.id)).innerJoin(applications, eq(shops.application, applications.id))
    .where(and(eq(products.id, id), publicProductPredicate()));
  if (!row?.content) return;
  const skus = await db.select({ ...publicSku, shop: productSkus.shop, photo: productSkus.photo })
    .from(productSkus).where(eq(productSkus.product, id));
  const [ocop] = await latestValidOcop(db, eq(productCertificates.product, id));
  return { ...row, content: row.content, skus, ocop };
}

export async function publicShopProducts(db: DB, shopId: string) {
  const ocop = latestValidOcop(db, eq(productCertificates.product, products.id)).as('ocop');
  const name = sql<string>`${products.published}->>'name'`;
  const rows = await db.select({ id: products.id, name, sku: publicSku, ocop: { stars: ocop.stars, expiresAt: ocop.expiresAt } })
    .from(products).innerJoin(shops, eq(products.shop, shops.id)).innerJoin(applications, eq(shops.application, applications.id))
    .leftJoin(productSkus, and(eq(productSkus.product, products.id), eq(productSkus.shop, shops.id)))
    .leftJoinLateral(ocop, sql`true`)
    .where(and(eq(shops.id, shopId), publicProductPredicate()))
    .orderBy(asc(name), asc(products.id), asc(productSkus.code));
  type Row = (typeof rows)[number];
  const catalog = new Map<string, Omit<Row, 'sku'> & { skus: NonNullable<Row['sku']>[] }>();
  for (const { sku, ...product } of rows) {
    const entry = catalog.get(product.id) ?? { ...product, skus: [] };
    if (sku) entry.skus.push(sku);
    catalog.set(product.id, entry);
  }
  return [...catalog.values()];
}
