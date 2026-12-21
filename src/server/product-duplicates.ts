import { and, eq, isNotNull, or } from 'drizzle-orm';
import { z } from 'zod';
import { requireThat, type DB } from './account';
import { canAccess, type Grant } from './authorization';
import { events, productCooperations, productDuplicateDecisions as decisions, products, shops, users } from './schema';

const normalize = (value: string) => value.normalize('NFC').trim().toLocaleLowerCase('vi').replace(/\s+/g, ' ');
type Product = typeof products.$inferSelect;

export async function duplicateCandidates(db: DB, product: Product) {
  const [shop] = await db.select({ owner: shops.owner }).from(shops).where(eq(shops.id, product.shop));
  if (!shop) return [];
  const rows = await db.select({ item: products, owner: shops.owner }).from(products)
    .innerJoin(shops, eq(shops.id, products.shop)).where(eq(products.producer, product.producer));
  const known = await db.select().from(decisions).where(or(eq(decisions.left, product.id), eq(decisions.right, product.id)));
  const current = product.published ?? product.draft;
  return rows.flatMap(({ item, owner }) => {
    if (item.id === product.id || (shop.owner === product.producer) === (owner === product.producer)) return [];
    const decision = known.find(({ left, right }) => left === item.id || right === item.id);
    const other = item.published ?? item.draft;
    const resembles = normalize(current.ingredients) === normalize(other.ingredients) && normalize(current.process) === normalize(other.process);
    return decision || resembles ? [{ item, equivalent: decision?.equivalent, ownListing: owner === product.producer }] : [];
  });
}

export async function lockProducer(db: DB, producer: string) {
  await db.select({ id: users.id }).from(users).where(eq(users.id, producer)).for('update');
}

export async function reviewDuplicate(db: DB, active: Grant, actor: string, id: string, otherId: string, equivalent: boolean, reason: string) {
  requireThat(canAccess(active, { action: 'moderation:review', target: { kind: 'platform' } }) && z.uuid().safeParse(id).success && z.uuid().safeParse(otherId).success && id !== otherId);
  requireThat(reason.trim().length > 0 && reason.length <= 500, 'Cần lý do phân xử.');
  await db.transaction(async (tx) => {
    const [item] = await tx.select().from(products).where(eq(products.id, id));
    requireThat(item);
    await lockProducer(tx, item.producer);
    const [other] = await tx.select().from(products).where(and(eq(products.id, otherId), eq(products.producer, item.producer)));
    requireThat(other && (await duplicateCandidates(tx, {...item,published:null})).some(({ item }) => item.id === otherId), 'Không tìm thấy cặp nghi trùng.');
    const [left, right] = [id, otherId].sort();
    const [previous] = await tx.select().from(decisions).where(and(eq(decisions.left, left), eq(decisions.right, right)));
    await tx.insert(decisions).values({ left, right, equivalent }).onConflictDoUpdate({ target: [decisions.left, decisions.right], set: { equivalent } });
    await tx.insert(events).values({ actor, role: active.role, target: `duplicate/${left}/${right}`, before: previous ? String(previous.equivalent) : 'pending', after: String(equivalent), reason: reason.trim() });
  });
}

export async function enforceDuplicateGate(db: DB, item: Product) {
  const [ownLink] = await db.select({ id: productCooperations.id }).from(productCooperations)
    .where(and(eq(productCooperations.product, item.id), eq(productCooperations.status, 'active')));
  const [shop] = await db.select({ owner: shops.owner }).from(shops).where(eq(shops.id, item.shop));
  const own = shop?.owner === item.producer;
  requireThat(!own || !ownLink, 'Sản phẩm đang liên kết với HTX; chưa thể bán riêng.');
  for (const { item: other, equivalent } of await duplicateCandidates(db, item)) {
    const [linked] = own ? await db.select({ id: productCooperations.id }).from(productCooperations)
      .where(and(eq(productCooperations.product, other.id), eq(productCooperations.cooperative, other.shop), eq(productCooperations.status, 'active'))) : [];
    const conflicting = own ? !!linked : !!other.published && !other.salesPaused;
    if (!conflicting) continue;
    requireThat(equivalent !== undefined, 'Cần kiểm duyệt nghi trùng trước khi mở bán.');
    requireThat(!equivalent, own ? 'Bản trùng đang liên kết với HTX.' : 'Bản trùng vẫn đang bán ở gian hàng riêng.');
  }
}

export async function pauseOwnSales(db: DB, active: Grant, actor: string, id: string, paused: boolean) {
  requireThat(active.role === 'Seller' && active.scope.kind === 'shop' && z.uuid().safeParse(id).success);
  const shop = active.scope.id;
  await db.transaction(async (tx) => {
    await lockProducer(tx, actor);
    const scope = and(eq(products.id, id), eq(products.shop, shop), eq(products.producer, actor), isNotNull(products.published), eq(products.salesPaused, !paused));
    const [item] = await tx.select().from(products).where(scope);
    requireThat(item, 'Không tìm thấy niêm yết riêng phù hợp.');
    if (!paused) await enforceDuplicateGate(tx, item);
    await tx.update(products).set({ salesPaused: paused }).where(scope);
    await tx.insert(events).values({ actor, role: active.role, target: 'product/' + id, before: paused ? 'accepting' : 'paused', after: paused ? 'paused' : 'accepting', reason: paused ? 'Dừng nhận đơn mới để liên kết HTX' : 'Mở bán lại' });
  });
}
