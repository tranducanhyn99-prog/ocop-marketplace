import { and, eq, sql, asc, inArray } from 'drizzle-orm';
import { z } from 'zod';
import type { Grant } from './authorization';
import { requireThat, type DB } from './account';
import {
  inventoryLots as lots,
  products,
  productSkus as skus,
  productionSteps as steps,
  cooperativeRecords,
} from './schema';
export async function journalLots(db: DB, g: Grant) {
  const self = g.role === 'Producer' && g.scope.kind === 'self';
  requireThat((self || (g.role === 'CooperativeManager' && g.scope.kind === 'cooperative')) && 'id' in g.scope);
  const maker = sql<string>`coalesce(${lots.producer},${products.producer})`;
  return db
    .select({ id: lots.id, code: lots.code, sku: skus.code, maker, shop: skus.shop, expiry: lots.expiresAt })
    .from(lots)
    .innerJoin(skus, eq(lots.sku, skus.id))
    .innerJoin(products, eq(skus.product, products.id))
    .where(self ? eq(maker, g.scope.id) : eq(skus.shop, g.scope.id));
}
export async function journal(db: DB, g: Grant) {
  const rows = await journalLots(db, g);
  const entries = await db
    .select()
    .from(steps)
    .where(
      inArray(
        steps.lot,
        rows.map((r) => r.id),
      ),
    )
    .orderBy(asc(steps.day));
  return { rows, entries: entries.filter((x) => g.role === 'Producer' || x.assisted) };
}
export async function addStep(db: DB, g: Grant, actor: string, input: Record<string, string>, fileKey: string) {
  const text = z.string().trim().min(1).max(100);
  const data = z
    .object({
      lot: z.uuid(),
      day: z.iso.date(),
      made: z.iso.date().optional(),
      region: text,
      alias: text,
      description: z.string().trim().min(1).max(500),
    })
    .safeParse(input);
  requireThat(
    data.success && fileKey && data.data.day <= new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10),
    'Kiểm tra ngày và nội dung nhật ký.',
  );
  const row = data.data,
    assisted = g.role === 'CooperativeManager';
  return db.transaction(async (tx) => {
    const lot = (await journalLots(tx, g)).find((x) => x.id === row.lot);
    requireThat(
      lot && (!lot.expiry || +new Date(row.made ?? row.day) < +lot.expiry),
      'Lô hoặc ngày sản xuất không hợp lệ.',
    );
    if (assisted && lot.maker !== actor) {
      const [consent] = await tx
        .select()
        .from(cooperativeRecords)
        .where(
          and(
            eq(cooperativeRecords.cooperative, lot.shop),
            eq(cooperativeRecords.producer, lot.maker),
            eq(cooperativeRecords.kind, 'consent'),
            eq(cooperativeRecords.status, 'allow'),
          ),
        )
        .for('share');
      requireThat(consent, 'Thành viên chưa cho phép nhập hộ.');
    }
    const [entry] = await tx
      .insert(steps)
      .values({
        ...row,
        made: row.made ?? row.day,
        producer: lot.maker,
        actor,
        fileKey,
        assisted,
        visible: input.visible === '1',
        state: assisted ? 'pending' : 'confirmed',
      })
      .returning();
    return entry;
  });
}
export async function confirmStep(db: DB, g: Grant, id: string, accept: boolean) {
  requireThat(g.role === 'Producer' && g.scope.kind === 'self' && z.uuid().safeParse(id).success);
  const [r] = await db
    .update(steps)
    .set({ state: accept ? 'confirmed' : 'rejected' })
    .where(and(eq(steps.id, id), eq(steps.producer, g.scope.id), eq(steps.state, 'pending')))
    .returning();
  requireThat(r, 'Không có công đoạn chờ bạn xác nhận.');
}
export const publicSteps = (db: DB, id: string) =>
  db
    .select({
      day: steps.day,
      made: steps.made,
      description: steps.description,
      alias: steps.alias,
      region: steps.region,
    })
    .from(steps)
    .where(and(eq(steps.lot, id), eq(steps.visible, true), eq(steps.state, 'confirmed')))
    .orderBy(asc(steps.day), asc(steps.id));
