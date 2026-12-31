import { savePhoto } from './product-images';
import { eq, and, or } from 'drizzle-orm';
import { z } from 'zod';
import type { Grant } from './authorization';
import { requireThat, type DB } from './account';
import {
  sanctions,events,
  products,
  productSkus,
  productDuplicateDecisions as decisions,
  cooperativeRecords,
} from './schema';
import { content, publishDraft } from './catalog-draft';
import { requireCategory } from './categories';
export function shopId(g: Grant) {
  requireThat(
    (g.role === 'Seller' && g.scope.kind === 'shop') ||
      (g.role === 'CooperativeManager' && g.scope.kind === 'cooperative'),
  );
  return g.scope.id;
}
export async function revise(db: DB, g: Grant, actor: string, input: Record<string, unknown>, image?:File) {
  const shop = shopId(g),
    id = z.uuid().safeParse(input.id);
  requireThat(id.success);
  await db.transaction(async (tx) => {
    const [p] = await tx
      .select()
      .from(products)
      .where(and(eq(products.shop, shop), eq(products.id, id.data)))
      .for('update');
    requireThat(p);
    await tx.update(sanctions).set({state:'superseded',decision:'Đã thay bằng hồ sơ mới.'}).where(and(eq(sanctions.product,p.id),eq(sanctions.measure,'reject'),or(eq(sanctions.state,'open'),eq(sanctions.state,'appeal'))));
    if (p.producer !== actor) {
      const [consent] = await tx
        .select()
        .from(cooperativeRecords)
        .where(
          and(
            eq(cooperativeRecords.producer, p.producer),
            eq(cooperativeRecords.cooperative, shop),
            eq(cooperativeRecords.kind, 'consent'),
            eq(cooperativeRecords.status, 'allow'),
          ),
        )
        .for('share');
      requireThat(consent, 'Thành viên chưa cho phép nhập hộ.');
    }
    const keep = input.photo === undefined || input.photo === 'keep';
    const changed = content.safeParse({ ...p.draft, ...input, photo:keep ? '' : input.photo });
    requireThat(changed.success, 'Kiểm tra lại thông tin sản phẩm.');
    await requireCategory(tx, changed.data.category);
    await tx.delete(decisions).where(or(eq(decisions.left, p.id), eq(decisions.right, p.id)));
    await tx
      .update(products)
      .set({
        draft: {...changed.data, photo: await savePhoto(image) ?? (keep ? p.draft.photo : changed.data.photo)},
        reviewState: 'pending',
        feedback: null,
        submittedAt: new Date(),
        confirmed: p.producer === actor,
      })
      .where(eq(products.id, p.id));
  });
}
export async function decide(db: DB, g: Grant, actor: string, id: string, action: string, reason: string) {
  requireThat(g.role === 'Moderator' && z.uuid().safeParse(id).success);
  if (action === 'approve') return publishDraft(db, g, actor, id);
  requireThat(['more', 'reject'].includes(action) && reason.trim() && reason.length <= 500, 'Cần lý do xử lý.');
  await db.transaction(async (tx) => {
    const [p] = await tx
      .update(products)
      .set({ reviewState: action, feedback: reason.trim() })
      .where(and(eq(products.id, id), eq(products.reviewState, 'pending'), eq(products.confirmed, true)))
      .returning();
    requireThat(p, 'Hồ sơ không còn chờ duyệt.');
    if(action==='reject'){
      const [c]=await tx.insert(sanctions).values({shop:p.shop,product:id,measure:'reject',severity:'Hồ sơ sản phẩm',reason,evidence:'Bản nộp '+p.submittedAt.toISOString()}).returning();
      await tx.insert(events).values({actor,role:g.role,target:'sanction/'+c.id,before:'pending',after:'reject',reason});
    }
    await tx
      .insert(events)
      .values({ actor, role: g.role, target: 'product/' + id, before: 'pending', after: action, reason });
  });
}
export async function price(db: DB, g: Grant, actor: string, id: string, value: number) {
  const shop = shopId(g);
  requireThat(
    z.uuid().safeParse(id).success && Number.isInteger(value) && value > 0 && value <= 2e9,
    'Giá không hợp lệ.',
  );
  await db.transaction(async (tx) => {
    const scope = and(eq(productSkus.shop, shop), eq(productSkus.id, id));
    const [sku] = await tx.select().from(productSkus).where(scope).for('update');
    requireThat(sku);
    await tx.update(productSkus).set({ price: value }).where(scope);
    await tx
      .insert(events)
      .values({
        actor,
        role: g.role,
        target: 'price/' + id,
        before: String(sku.price),
        after: String(value),
        reason: 'Cập nhật giá SKU',
      });
  });
}
