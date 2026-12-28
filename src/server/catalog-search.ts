import { settings, type Rules } from './settings';
import { and, asc, desc, eq, inArray, isNotNull, sql, type SQL } from 'drizzle-orm';
import type { DB } from './account';
import {
  sanctions,ratings,shippedLots,deliveryRoutes,
  applications,
  checkoutHolds,
  checkoutOrders,
  cooperativeRecords,
  inventoryLots,
  productCertificates,
  productCooperations,
  productSkus,
  products,
  productionSites,
  shops,
} from './schema';

export const searchGroups = ['product', 'shop', 'cooperative'] as const;
export type SearchGroup = (typeof searchGroups)[number];

import { reservedStatuses } from './lot-planning';
import { validOcop } from './ocop';
import { provinces } from './provinces';

export const sorting = {
  relevance: 'Liên quan',
  sold: 'Bán chạy',
  newest: 'Mới nhất',
  priceAsc: 'Giá thấp đến cao',
  priceDesc: 'Giá cao đến thấp',
  rating: 'Đánh giá cao',
};
export type SearchFilters = {
  stars?: number | 'all';
  category?: string;
  season?: string;
  province?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  destination?: string;
  rating?: number;
  sort?: keyof typeof sorting;
};
export function parseSearchFilters(params: URLSearchParams): SearchFilters {
  const amount = (key: string) => {
    const s = params.get(key);
    return s && /^\d{1,10}$/.test(s) ? Number(s) : undefined;
  };
  const stars = Number(params.get('stars')),
    rating = Number(params.get('rating')),
    sort = params.get('sort') || 'relevance';
  return {
    stars: params.get('stars') === 'all' ? 'all' : [3, 4, 5].includes(stars) ? stars : undefined,
    rating: rating > 0 && rating <= 5 ? rating : undefined,
    sort: Object.hasOwn(sorting, sort) ? (sort as keyof typeof sorting) : 'relevance',
    category: params.get('category')?.slice(0, 100) || undefined,
    season: params.get('season')?.slice(0, 100) || undefined,
    province: params.get('province')?.slice(0, 2) || undefined,
    destination: params.get('destination')?.slice(0, 2) || undefined,
    minPrice: amount('minPrice'),
    maxPrice: amount('maxPrice'),
    inStock: params.get('inStock') === '1',
  };
}
function ranking(filters: SearchFilters, query: string) {
  const rating = sql`(select avg(${ratings.stars}) from ${ratings} where ${ratings.product}=${products.id} and ${ratings.hidden} is null)`;
  const price = sql`(select min(${productSkus.price}) from ${productSkus} where ${productSkus.product}=${products.id})`;
  const order = {
    sold: sql`(select coalesce(sum(${shippedLots.quantity}),0) from ${shippedLots} join ${productSkus} on ${productSkus.id}=${shippedLots.sku} join ${checkoutOrders} on ${checkoutOrders.id}=${shippedLots.order} where ${productSkus.product}=${products.id} and ${checkoutOrders.status} in ('delivered','completed')) desc`,
    rating: sql`${rating} desc nulls last`,
    newest: sql`coalesce(${products.reviewedAt},${products.submittedAt}) desc`,
    priceAsc: sql`${price} asc nulls last`,
    priceDesc: sql`${price} desc nulls last`,
    relevance: sql`word_similarity(lower(unaccent(${query}::text)),lower(unaccent(${products.published}->>'name'))) desc`,
  };
  return {
    by: order[filters.sort ?? 'relevance'],
    threshold: filters.rating ? sql`${rating}>=${filters.rating}` : undefined,
  };
}
function variants(f: SearchFilters,rules:Rules) {
  if (f.minPrice === undefined && f.maxPrice === undefined && !f.inStock && !f.destination) return;
  const data = products.published;
  const stock = (
    hours: SQL,
  ) => sql`exists(select 1 from ${inventoryLots} where ${inventoryLots.sku}=${productSkus.id}
 and not ${inventoryLots.isolated} and ${inventoryLots.quantity}>(select coalesce(sum(${checkoutHolds.quantity}),0)
 from ${checkoutHolds} join ${checkoutOrders} on ${checkoutOrders.id}=${checkoutHolds.order}
 where ${checkoutHolds.lot}=${inventoryLots.id} and ${inArray(checkoutOrders.status, reservedStatuses)})
 and (${inventoryLots.expiresAt} is null or ${inventoryLots.expiresAt}>now()+(${hours}+coalesce((${data}->>'remainingHours')::integer,0))*interval '1 hour'))`;
  const prep=sql`case when coalesce(${data}->>'shippingClass',case when ${data}->>'category'='Nông sản' then 'fresh' else 'regular' end)='fresh' then ${rules.prepareFresh}::int else ${rules.prepareOther}::int end`;
  const route = deliveryRoutes;
  const eligible = f.destination
    ? sql`coalesce(${data}->>'transport','ambient')<>'cold' and exists(select 1 from ${route}
 where ${route.shop}=${products.shop} and ${route.province}=${f.destination} and ${route.hours}<=${rules.maxHours} and ${route.hours}<=coalesce((${data}->>'maxDeliveryHours')::integer,48) and ${stock(sql`${route.hours}+${prep}`)})`
    : f.inStock
      ? stock(sql`0`)
      : sql`true`;
  return sql`exists(select 1 from ${productSkus} where ${productSkus.product}=${products.id} and ${productSkus.price} between ${Math.min(f.minPrice ?? 0, 2000000001)} and ${Math.min(f.maxPrice ?? 2000000000, 2000000000)} and ${eligible})`;
}
export async function searchCatalog(
  db: DB,
  group: SearchGroup,
  query: string,
  page: number,
  filters: SearchFilters = {},
) {
  const tokens = query.slice(0, 120).trim().split(/\s+/).filter(Boolean).slice(0, 8);
  const matches = (field: SQL) =>
    tokens.map((token) => sql`strpos(lower(unaccent(${field})), lower(unaccent(${token}))) > 0`);
  const approved = eq(applications.state, 'approved');
  const rank = ranking(filters, query.slice(0, 120));
  const category = sql<string>`${products.published}->>'category'`;
  const filteredCatalog = and(
    publicProductPredicate(),
    filters.stars
      ? sql`exists (select 1 from ${productCertificates} where ${productCertificates.product} = ${products.id} and ${validOcop()} and ${filters.stars === 'all' ? sql`${productCertificates.stars} in (3, 4, 5)` : sql`${productCertificates.stars} = ${filters.stars}`})`
      : undefined,
    filters.season ? sql`${products.published}->>'season' = ${filters.season}` : undefined,
    filters.province ? sql`${applications.profile}->>'province' = ${filters.province}` : undefined,
    rank.threshold,
    variants(filters,await settings(db)),
  );
  const publicProduct = and(filteredCatalog, filters.category ? sql`${category} = ${filters.category}` : undefined);
  const size = 12,
    offset = (page - 1) * size;
  const name = sql<string>`${products.published}->>'name'`;
  const matchingText = sql`concat_ws(' ', ${name}, ${products.published}->>'brand', ${products.published}->>'origin', ${products.published}->>'tags', ${applications.profile}->>'name', ${applications.profile}->>'publicRegion')`;
  const visible =
    group === 'product'
      ? await db
          .select({ id: products.id, name })
          .from(products)
          .innerJoin(shops, eq(products.shop, shops.id))
          .innerJoin(applications, eq(shops.application, applications.id))
          .where(and(publicProduct, ...matches(matchingText)))
          .orderBy(rank.by, asc(sql`${products.published}->>'name'`), asc(products.id))
          .limit(size + 1)
          .offset(offset)
      : await db
          .select({ id: shops.id, name: sql<string>`${applications.profile}->>'name'` })
          .from(shops)
          .innerJoin(applications, eq(shops.application, applications.id))
          .where(
            and(
              approved,
              group === 'cooperative' ? sql`${applications.profile}->>'kind' = 'HTX'` : undefined,
              ...matches(
                sql`concat_ws(' ', ${applications.profile}->>'name', ${applications.profile}->>'place', ${applications.profile}->>'publicRegion')`,
              ),
            ),
          )
          .orderBy(asc(sql`${applications.profile}->>'name'`), asc(shops.id))
          .limit(size + 1)
          .offset(offset);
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
    and not ${productCertificates.superseded} and (${productCertificates.revoked} or (${productCertificates.expiresAt} <= now() and (${products.localApproval} is null or ${products.localApproval}<${productCertificates.expiresAt})))) or exists (select 1 from ${productCertificates}
    where ${productCertificates.product} = ${products.id} and ${validOcop()}))`;
  return and(
    eq(applications.state, 'approved'),
    isNotNull(products.published),
    eq(products.salesPaused, false),
    sql`not exists(select 1 from ${sanctions} where ${sanctions.shop}=${products.shop} and ${sanctions.state}<>'lifted' and (${sanctions.measure} in ('suspend','lock') or (${sanctions.product}=${products.id} and ${sanctions.measure}='hide')))`,
    sellerEligible,
    noExpiredOnly,
  );
}
