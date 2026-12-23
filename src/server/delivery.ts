import { settings } from './settings';
import { and, eq, isNotNull } from 'drizzle-orm';
import { z } from 'zod';
import { requireThat, type DB } from './account';
import { canAccess, type Grant } from './authorization';
import { deliveryRoutes, productSkus, products } from './schema';
import { validProvince } from './provinces';
import { planLots, type Lot } from './lot-planning';

export function preparationHours(kind?:string) {
  return kind==='fresh'?12:48;
}
export function deliveryTiming(product:{shippingClass?:'fresh'|'regular'|'fragile';category:string},hours:number,rules?:Awaited<ReturnType<typeof settings>>) {
  const deliveryClass=product.shippingClass??(product.category==='Nông sản'?'fresh':'regular');
  const prep=rules ? (deliveryClass==='fresh'?rules.prepareFresh:rules.prepareOther) : preparationHours(deliveryClass);
  return {deliveryClass,hours,preparationHours:prep,etaHours:prep+hours};
}

export const listDeliveryRoutes = (db: DB, shop: string) => db.select().from(deliveryRoutes).where(eq(deliveryRoutes.shop, shop));

export async function saveDeliveryRoute(db: DB, grant: Grant, input: Record<string, string>) {
  requireThat(grant.scope.kind === 'shop' && canAccess(grant, { action: 'shop:manage', target: grant.scope }));
  const amount=z.coerce.number().int().min(0).max(10_000_000).default(0);
  const parsed = z.object({pickup:z.string().trim().min(1).max(250),freshFee:amount,fragileFee:amount, province: z.string().refine(validProvince), service: z.enum(['standard', 'express']),
    hours: z.coerce.number().int().min(1).max(720), baseFee: z.coerce.number().int().min(0).max(10_000_000),
    feePerKg: z.coerce.number().int().min(0).max(10_000_000) }).safeParse(input);
  requireThat(parsed.success, 'Tuyến giao không hợp lệ.');
  const row = { shop: grant.scope.id, ...parsed.data };
  await db.insert(deliveryRoutes).values(row).onConflictDoUpdate({ target: [deliveryRoutes.shop, deliveryRoutes.province, deliveryRoutes.service], set: parsed.data });
}

export async function quoteDelivery(db: DB, shop: string, sku: string, province: string, service: string, quantity: number, lots: Lot[], now = new Date()) {
  const fail = (reason: string) => ({ ok: false as const, reason });
  if (!validProvince(province) || !['standard', 'express'].includes(service) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 1000) return fail('Thông số giao hàng không hợp lệ.');
  const [variant] = await db.select({ grams: productSkus.grams, product: products.published }).from(productSkus)
    .innerJoin(products, eq(products.id, productSkus.product))
    .where(and(eq(productSkus.id, sku), eq(productSkus.shop, shop), isNotNull(products.published)));
  if (!variant?.product) return fail('SKU chưa công bố.');
  if (variant.product.transport === 'cold') return fail('P0 chưa hỗ trợ tuyến cần chuỗi lạnh.');
  const [route] = await db.select().from(deliveryRoutes).where(and(eq(deliveryRoutes.shop, shop), eq(deliveryRoutes.province, province), eq(deliveryRoutes.service, service)));
  if (!route) return fail('Gian hàng chưa hỗ trợ dịch vụ giao đến tỉnh/thành này.');
  const rules=await settings(db);
  if (route.hours > rules.maxHours || route.hours > (variant.product.maxDeliveryHours ?? 48)) return fail('Tuyến vượt thời gian giao tối đa của sản phẩm.');
  const timing=deliveryTiming(variant.product,route.hours,rules);
  const eta = new Date(now.getTime() + timing.etaHours * 3_600_000);
  const proposal = planLots(lots, quantity, eta, (variant.product.remainingHours ?? 0) * 3_600_000);
  return { ok: true as const, eta, ...timing, fee: rules.extraFee + baseRate(route,timing.deliveryClass) + Math.ceil(variant.grams * quantity / 1000) * route.feePerKg, proposal };
}
export function baseRate(route:typeof deliveryRoutes.$inferSelect,kind?:string){
 return route.baseFee+(kind==='fresh'?route.freshFee:kind==='fragile'?route.fragileFee:0);
}
