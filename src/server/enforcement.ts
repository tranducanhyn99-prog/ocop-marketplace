import { publishDraft } from './catalog-draft';
import { and, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { type DB, requireThat } from './account';
import type { Grant } from './authorization';
import {
  sanctions as cases,
  sanctionOrders as reviews,
  moderationRules as rules,
  products,
  shops,
  checkoutOrders,
  events,
  inventoryLots,
  productSkus,
} from './schema';
import { writeCaseEvidence } from './case-files';
import { recallLot } from './after-sales';
type Actor = { active: Grant; user: { id: string } };
const admin = (a: Actor) => a.active.role === 'Admin' && a.active.scope.kind === 'platform';
const staff = (a: Actor) => admin(a) || (a.active.role === 'Moderator' && a.active.scope.kind === 'platform');
const valid = (id: string) => z.uuid().safeParse(id).success;
const note = (str: string) => str.trim() && str.length <= 500;
export const measures = {
  remind: 'Nhắc nhở',
  more: 'Yêu cầu bổ sung',
  warn: 'Cảnh báo',
  restrict: 'Hạn chế đăng',
  hide: 'Tạm ẩn',
  suspend: 'Đình chỉ bán',
  lock: 'Khóa dài hạn',
  safety: 'Cách ly lô',
};
export const ruleKinds = { category: 'Danh mục hạn chế', ban: 'Nội dung cấm', keyword: 'Từ khóa cảnh báo' };
export function scope(a: Actor) {
  if (staff(a)) return undefined;
  requireThat(a.active.role === 'Seller' && a.active.scope.kind === 'shop');
  return eq(cases.shop, a.active.scope.id);
}
function audit(tx: DB, a: Actor, target: string, before: string, after: string, reason: string) {
  return tx.insert(events).values({ actor: a.user.id, role: a.active.role, target, before, after, reason });
}
export async function policy(db: DB, a: Actor, kind: string, value: string) {
  requireThat(admin(a) && note(value));
  return db.transaction(async (tx) => {
    if (kind === 'disable') {
      requireThat(valid(value));
      const [rule] = await tx
        .update(rules)
        .set({ active: false })
        .where(and(eq(rules.id, value), eq(rules.active, true)))
        .returning();
      requireThat(rule);
      await audit(tx, a, 'rule/' + rule.id, rule.kind, 'disabled', rule.value);
      return;
    }
    requireThat(Object.hasOwn(ruleKinds, kind));
    const [rule] = await tx.insert(rules).values({ kind, value: value.trim() }).returning();
    await audit(tx, a, 'rule/' + rule.id, 'new', kind, rule.value);
  });
}
type Input = {
  product: string;
  severity: string;
  measure: string;
  reason: string;
  evidence: string;
  lot?: string;
  file?: File;
};
export async function enforce(db: DB, a: Actor, x: Input) {
  const { product, severity, measure, reason, evidence, lot } = x;
  const levels: Record<string, string[]> = {
    minor: ['remind', 'more'],
    medium: ['warn', 'restrict', 'more'],
    serious: ['hide', 'suspend', 'lock', 'safety'],
  };
  requireThat(
    staff(a) &&
      valid(product) &&
      note(reason) &&
      note(evidence) &&
      Object.hasOwn(levels, severity) &&
      levels[severity].includes(measure),
    'Kiểm tra mức độ, biện pháp và bằng chứng.',
  );
  requireThat(measure !== 'lock' || admin(a), 'Chỉ quản trị viên được khóa dài hạn.');
  return db.transaction(async (tx) => {
    const [p] = await tx.select().from(products).where(eq(products.id, product)).for('update');
    requireThat(p);
    const shop = p.shop;
    const [store] = await tx.select().from(shops).where(eq(shops.id, shop)).for('update');
    requireThat(store.owner !== a.user.id && p.producer !== a.user.id);
    if (measure === 'safety') {
      requireThat(lot && valid(lot), 'Cần mã lô hợp lệ.');
      const [row] = await tx
        .select()
        .from(inventoryLots)
        .innerJoin(productSkus, eq(inventoryLots.sku, productSkus.id))
        .where(and(eq(inventoryLots.id, lot), eq(productSkus.product, product)));
      requireThat(row, 'Lô không thuộc sản phẩm.');
      await recallLot(tx, shop, lot, reason);
    }
    const file = x.file?.size ? await writeCaseEvidence(x.file) : undefined;
    const [c] = await tx
      .insert(cases)
      .values({ product, shop, measure, severity, reason, evidence, file })
      .returning();
    if (['suspend', 'lock'].includes(measure)) {
      const pending = await tx
        .select({ order: checkoutOrders.id })
        .from(checkoutOrders)
        .where(
          and(
            eq(checkoutOrders.shop, shop),
            inArray(checkoutOrders.status, [
              'held_online',
              'held_cod',
              'allocated',
              'shipped',
              'delivered',
              'returning',
            ]),
          ),
        );
      if (pending.length) await tx.insert(reviews).values(pending.map((r) => ({ ...r, sanction: c.id })));
    }
    await audit(tx, a, 'sanction/' + c.id, 'new', measure, reason);
    return c;
  });
}
export async function inspect(db: DB, a: Actor, id: string, order: string, message: string) {
  requireThat(admin(a) && valid(id) && valid(order) && note(message));
  await db.transaction(async (tx) => {
    const [r] = await tx
      .update(reviews)
      .set({ note: message })
      .where(and(eq(reviews.sanction, id), eq(reviews.order, order)))
      .returning();
    requireThat(r);
    await audit(tx, a, 'sanction/' + id, order, 'reviewed', message);
  });
}
export async function appeal(db: DB, a: Actor, id: string, message: string, file?: File) {
  requireThat(a.active.role === 'Seller' && valid(id) && note(message));
  const filter = scope(a);
  await db.transaction(async (tx) => {
    const [c] = await tx
      .select()
      .from(cases)
      .where(and(filter, eq(cases.id, id), eq(cases.state, 'open')))
      .for('update');
    requireThat(c);
    const attachment = file?.size ? await writeCaseEvidence(file) : undefined;
    await tx.update(cases).set({ state: 'appeal', explanation: message, attachment }).where(eq(cases.id, id));
    await audit(tx, a, 'sanction/' + id, 'open', 'appeal', 'Đã nhận giải trình riêng');
  });
}
export async function resolve(db: DB, a: Actor, id: string, lift: boolean, message: string) {
  requireThat(admin(a) && valid(id) && note(message));
  await db.transaction(async (tx) => {
    const state = lift ? 'lifted' : 'upheld';
    const [c] = await tx
      .update(cases)
      .set({ state, decision: message })
      .where(and(eq(cases.id, id), eq(cases.state, 'appeal')))
      .returning();
    requireThat(c);
    const [store] = await tx.select().from(shops).where(eq(shops.id, c.shop));
    requireThat(store.owner !== a.user.id);
    if (c.measure === 'reject' && lift) await publishDraft(tx, a.active, a.user.id, c.product, c.id);
    await audit(tx, a, 'sanction/' + id, 'appeal', state, message);
  });
}
