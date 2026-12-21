import { and, asc, desc, eq, inArray, isNotNull, sql, type SQL } from 'drizzle-orm';
import type { DB } from './account';
import { validOcop } from './ocop';
import { provinces } from './provinces';
import { applications, checkoutHolds, checkoutOrders, cooperativeRecords, inventoryLots, productCertificates, productCooperations, productSkus, products, productionSites, shops } from './schema';
import { reservedStatuses } from './lot-planning';

export const searchGroups = ['product', 'shop', 'cooperative'] as const;
export type SearchGroup = (typeof searchGroups)[number];

export type SearchFilters = { stars?: number; category?: string; season?: string; province?: string; maxPrice?: number; inStock?: boolean };
export function parseSearchFilters(params: URLSearchParams): SearchFilters {
  const max = params.get('maxPrice');
  const stars = Number(params.get('stars'));
  return { stars: [3,4,5].includes(stars) ? stars : undefined, category: params.get('category')?.slice(0, 100), season: params.get('season')?.slice(0, 100),
    province: params.get('province')?.slice(0, 2), maxPrice: max && /^\d{1,10}$/.test(max) ? Number(max) : undefined, inStock: params.get('inStock') === '1' };
}
export async function searchCatalog(db: DB, group: SearchGroup, query: string, page: number, filters: SearchFilters = {}) {
  const tokens = query.slice(0, 120).trim().split(/\s+/).filter(Boolean).slice(0, 8);
  const matches = (field: SQL) => tokens.map((token) => sql`strpos(lower(unaccent(${field})), lower(unaccent(${token}))) > 0`);
  const approved = eq(applications.state, 'approved');
  const category = sql<string>`${products.published}->>'category'`;
  const filteredCatalog = and(publicProductPredicate(),
    filters.stars ? sql`exists (select 1 from ${productCertificates} where ${productCertificates.product} = ${products.id} and ${validOcop()} and ${productCertificates.stars} = ${filters.stars})` : undefined,
    filters.season ? sql`${products.published}->>'season' = ${filters.season}` : undefined,
    filters.province ? sql`${applications.profile}->>'province' = ${filters.province}` : undefined,
    filters.maxPrice !== undefined || filters.inStock ? sql`exists (select 1 from ${productSkus} where ${productSkus.product} = ${products.id}
      and (${filters.maxPrice ?? 2_000_000_000} >= ${productSkus.price})
      and (${!filters.inStock} or exists (select 1 from ${inventoryLots} where ${inventoryLots.sku} = ${productSkus.id}
        and not ${inventoryLots.isolated} and ${inventoryLots.quantity} > (select coalesce(sum(${checkoutHolds.quantity}), 0)
          from ${checkoutHolds} join ${checkoutOrders} on ${checkoutOrders.id} = ${checkoutHolds.order}
          where ${checkoutHolds.lot} = ${inventoryLots.id} and ${inArray(checkoutOrders.status, reservedStatuses)})
        and (${inventoryLots.expiresAt} is null or ${inventoryLots.expiresAt} > now()))))` : undefined);
  const publicProduct = and(filteredCatalog, filters.category ? sql`${category} = ${filters.category}` : undefined);
  const size = 12, offset = (page - 1) * size;
  const name = sql<string>`${products.published}->>'name'`;
  const matchingText = sql`concat_ws(' ', ${name}, ${products.published}->>'brand', ${products.published}->>'origin', ${products.published}->>'tags', ${applications.profile}->>'name', ${applications.profile}->>'publicRegion')`;
  const visible = group === 'product'
    ? await db.select({ id: products.id, name }).from(products)
      .innerJoin(shops, eq(products.shop, shops.id)).innerJoin(applications, eq(shops.application, applications.id))
      .where(and(publicProduct, ...matches(matchingText)))
      .orderBy(asc(sql`${products.published}->>'name'`), asc(products.id)).limit(size + 1).offset(offset)
    : await db.select({ id: shops.id, name: sql<string>`${applications.profile}->>'name'` }).from(shops)
      .innerJoin(applications, eq(shops.application, applications.id))
      .where(and(approved, group === 'cooperative' ? sql`${applications.profile}->>'kind' = 'HTX'` : undefined,
        ...matches(sql`concat_ws(' ', ${applications.profile}->>'name', ${applications.profile}->>'place', ${applications.profile}->>'publicRegion')`)))
      .orderBy(asc(sql`${applications.profile}->>'name'`), asc(shops.id)).limit(size + 1).offset(offset);
  const result = { items: visible.slice(0, size), page, hasNext: visible.length > size };
  if (group !== 'product' || visible.length || !tokens.length || page !== 1) {
    return { ...result, suggestions: [], relatedCategories: [] };
  }
  const similarity = (field: SQL) => sql`word_similarity(lower(unaccent(${tokens.join(' ')})), lower(unaccent(${field})))`;
  const productScore = similarity(matchingText);
  const categoryScore = sql`greatest(${productScore}, ${similarity(category)})`;
  const [suggestions, categories] = await Promise.all([
    db.select({ id: products.id, name }).from(products).innerJoin(shops, eq(products.shop, shops.id))
      .innerJoin(applications, eq(shops.application, applications.id))
      .where(and(publicProduct, sql`${productScore} >= 0.3`))
      .orderBy(desc(productScore), asc(products.id)).limit(4),
    db.select({ name: category }).from(products).innerJoin(shops, eq(products.shop, shops.id))
      .innerJoin(applications, eq(shops.application, applications.id))
      .where(and(filteredCatalog, isNotNull(category), sql`${categoryScore} >= 0.3`))
      .groupBy(category).orderBy(desc(sql`max(${categoryScore})`), asc(category)).limit(4),
  ]);
  return { ...result, suggestions, relatedCategories: categories.map(({ name }) => name) };
}

export function publicProductPredicate() {
  const sellerEligible = sql`(${shops.owner} = ${products.producer} or exists (
    select 1 from ${productCooperations} inner join ${cooperativeRecords}
      on ${cooperativeRecords.producer} = ${products.producer} and ${cooperativeRecords.cooperative} = ${shops.id}
      and ${cooperativeRecords.kind} = 'membership' and ${cooperativeRecords.status} = 'active'
    inner join ${productionSites} on ${productionSites.producer} = ${cooperativeRecords.producer}
    where ${applications.profile}->>'kind' = 'HTX'
      and ${productionSites.province} = ${applications.profile}->>'province'
      and ${productionSites.province} in (${sql.join(Object.keys(provinces).map(code => sql`${code}`), sql`, `)})
      and ${productCooperations.product} = ${products.id} and ${productCooperations.cooperative} = ${shops.id}
      and ${productCooperations.status} = 'active'
  ))`;
  const noExpiredOnly = sql`(not exists (select 1 from ${productCertificates} where ${productCertificates.product} = ${products.id}
    and (${productCertificates.revoked} or ${productCertificates.expiresAt} <= now())) or exists (select 1 from ${productCertificates}
    where ${productCertificates.product} = ${products.id} and ${validOcop()}))`;
  return and(eq(applications.state, 'approved'), isNotNull(products.published), eq(products.salesPaused, false), sellerEligible, noExpiredOnly);
}
