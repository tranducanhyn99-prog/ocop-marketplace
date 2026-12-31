import { asc, eq, inArray, sql } from 'drizzle-orm';
import { applications, productSkus, products, shops } from '../server/schema';
import type { database } from '../server/account';
import { CatalogPhoto } from './catalog-photo';

export async function catalogOffers(db: ReturnType<typeof database>, ids: string[]) {
  // Display one actual offer per product, using the same SKU for price and pack.
  const offers = await db.selectDistinctOn([productSkus.product], {
    product: productSkus.product, shop: sql<string>`${applications.profile}->>'name'`,
    photo: sql<string | null>`coalesce(nullif(${productSkus.photo}, ''), ${products.published}->>'photo')`,
    pack: productSkus.package, grams: productSkus.grams, price: productSkus.price,
  }).from(productSkus)
    .innerJoin(products, eq(products.id, productSkus.product))
    .innerJoin(shops, eq(shops.id, productSkus.shop))
    .innerJoin(applications, eq(applications.id, shops.application))
    .where(inArray(productSkus.product, ids))
    .orderBy(asc(productSkus.product), asc(productSkus.price), asc(productSkus.id));
  return new Map(offers.map(offer => [offer.product, offer]));
}

export function OfferPhoto({offer}: {offer?: {product: string; photo: string | null}}) {
  return offer?.photo ? <CatalogPhoto id={offer.product} photo={offer.photo}
    alt="" className="offer-photo" width={240} height={180} /> : null;
}
