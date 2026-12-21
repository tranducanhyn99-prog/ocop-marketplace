import { and, eq, inArray, isNotNull, sql } from 'drizzle-orm';
import { z } from 'zod';
import { Invalid, requireThat, type DB } from './account';
import { canAccess, type Grant } from './authorization';
import { reservedStatuses } from './lot-planning';
import { applications, checkoutHolds, checkoutOrders, cooperativeRecords, events, inventoryLots, products, productSkus, shops } from './schema';

export function stockSkus(db: DB, shop: string) {
  return db.select({ id: productSkus.id, code: productSkus.code, price: productSkus.price, category: sql<string>`${products.published}->>'category'` }).from(productSkus)
    .innerJoin(products, eq(productSkus.product, products.id))
    .where(and(eq(productSkus.shop, shop), isNotNull(products.published)));
}

export async function stockLots(db: DB, shop: string, sku: string) {
  if (!z.uuid().safeParse(sku).success) return [];
  return db.select({ lot: inventoryLots }).from(inventoryLots).innerJoin(productSkus, eq(inventoryLots.sku, productSkus.id))
    .innerJoin(products, eq(productSkus.product, products.id))
    .where(and(eq(productSkus.shop, shop), eq(productSkus.id, sku), isNotNull(products.published)));
}

export async function publicLot(db: DB, id: string) {
  if (!z.uuid().safeParse(id).success) return;
  const [row] = await db.select({ code: inventoryLots.code, isolated: inventoryLots.isolated, expiresAt: inventoryLots.expiresAt,
    name: products.published, sku: productSkus.code, shopId: shops.id }).from(inventoryLots)
    .innerJoin(productSkus, eq(inventoryLots.sku, productSkus.id)).innerJoin(products, eq(productSkus.product, products.id))
    .innerJoin(shops, eq(shops.id, productSkus.shop)).innerJoin(applications, eq(applications.id, shops.application))
    .where(and(eq(inventoryLots.id, id), isNotNull(products.published), eq(applications.state, 'approved')));
  if (!row?.name) return;
  return { code: row.code, isolated: row.isolated, expiresAt: row.expiresAt, name: row.name.name, origin: row.name.origin, sku: row.sku, shopId: row.shopId };
}

export const activeLotProducers = (db:DB,shop:string) => db.select({id:cooperativeRecords.producer}).from(cooperativeRecords)
  .where(and(eq(cooperativeRecords.cooperative,shop),eq(cooperativeRecords.kind,'membership'),eq(cooperativeRecords.status,'active')));

export async function updateStock(db: DB, grant: Grant, actor: string, input: Record<string, string>) {
  requireThat(grant.scope.kind === 'shop' && canAccess(grant, { action: 'inventory:manage', target: grant.scope }));
  const shop = grant.scope.id;
  requireThat(z.uuid().safeParse(input.sku).success && /^(receive|adjust|isolate)$/.test(input.action));
  const reason = input.reason.trim();
  requireThat(reason.length && reason.length <= 500, 'Nhập lý do, tối đa 500 ký tự.');
  const quantity = Number(input.quantity);
  requireThat(input.action === 'isolate' || (/^\d+$/.test(input.quantity) && Number.isSafeInteger(quantity) && quantity <= 2_000_000 && (input.action !== 'receive' || quantity > 0)), 'Số lượng phải là số nguyên hợp lệ.');
  const expiry = input.expiry ? new Date(input.expiry + 'T00:00:00+07:00') : null;
  requireThat(!expiry || (/^\d{4}-\d{2}-\d{2}$/.test(input.expiry) && Number.isFinite(expiry.getTime()) && new Date(expiry.getTime() + 7 * 3600000).toISOString().slice(0,10) === input.expiry), 'Ngày hết hạn không hợp lệ.');
  try {
    await db.transaction(async (tx) => {
      const [sku] = await tx.select({ id: productSkus.id, producer:products.producer }).from(productSkus).innerJoin(products, eq(products.id, productSkus.product))
        .where(and(eq(productSkus.id, input.sku), eq(productSkus.shop, shop), isNotNull(products.published)));
      requireThat(sku, 'Không có SKU đã công bố trong phạm vi.');
      let before = 'none';
      let after = String(quantity);
      let id: string;
      if (input.action === 'receive') {
        const code = input.code.trim().toUpperCase();
        requireThat(/^[A-Z0-9_-]{1,40}$/.test(code), 'Mã lô không hợp lệ.');
        const producer = input.producer || sku.producer;
        requireThat(producer === sku.producer || (await activeLotProducers(tx,shop)).some(p => p.id === producer),'Chỉ chọn thành viên HTX còn liên kết khi nhập lô.');
        const [row] = await tx.insert(inventoryLots).values({ sku:sku.id, code, producer, quantity, receivedQuantity:quantity, expiresAt:expiry }).returning();
        id = row.id;
      } else {
        requireThat(z.uuid().safeParse(input.id).success);
        const scope = and(eq(inventoryLots.sku, sku.id), eq(inventoryLots.id, input.id));
        const [row] = await tx.select().from(inventoryLots).where(scope).for('update');
        requireThat(row, 'Không tìm thấy lô trong phạm vi.');
        if (input.action === 'adjust') {
          const [reserved] = await tx.select({quantity:sql<number>`coalesce(sum(${checkoutHolds.quantity}), 0)`.mapWith(Number)})
            .from(checkoutHolds).innerJoin(checkoutOrders,eq(checkoutOrders.id,checkoutHolds.order))
            .where(and(eq(checkoutHolds.lot,row.id),inArray(checkoutOrders.status,reservedStatuses)));
          requireThat(quantity >= reserved.quantity,'Không thể giảm tồn vật lý dưới lượng đang giữ hoặc đã phân bổ.');
        }
        id = row.id;
        before = input.action === 'adjust' ? String(row.quantity) : JSON.stringify({ isolated: row.isolated, quantity: row.quantity });
        if (input.action === 'isolate') after = JSON.stringify({ isolated: true, quantity: row.quantity });
        await tx.update(inventoryLots).set(input.action === 'adjust' ? { quantity } : { isolated: true }).where(scope);
      }
      await tx.insert(events).values({ actor, role: grant.role, target: 'lot/' + id, before, after, reason });
    });
  } catch (error) {
    if (error instanceof Error && (error.cause as { code?: string })?.code === '23505') throw new Invalid('Mã lô đã tồn tại cho SKU này.');
    throw error;
  }
}
