import { and, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { requireThat, type DB } from './account';
import type { Grant } from './authorization';
import { duplicateCandidates, lockProducer } from './product-duplicates';
import { applications, cooperativeRecords, productCooperations as links, products, shops } from './schema';

const uuid = (value: string) => z.uuid().safeParse(value).success;
function identity(grant: Grant) {
  if (grant.role === 'Producer' && grant.scope.kind === 'self') return { side: 'producer', id: grant.scope.id } as const;
  if (grant.role === 'CooperativeManager' && grant.scope.kind === 'cooperative') return { side: 'cooperative', id: grant.scope.id } as const;
}

export async function cooperationOverview(db: DB, grant: Grant) {
  const actor = identity(grant);
  requireThat(actor);
  const membership = and(eq(cooperativeRecords.kind, 'membership'), eq(cooperativeRecords.status, 'active'),
    actor.side === 'producer' ? eq(cooperativeRecords.producer, actor.id) : eq(cooperativeRecords.cooperative, actor.id));
  const eligible = await db.select({ product: products.id, name: products.draft, cooperative: shops.id, organization: applications.profile })
    .from(cooperativeRecords).innerJoin(products, eq(products.producer, cooperativeRecords.producer))
    .innerJoin(shops, eq(shops.id, cooperativeRecords.cooperative)).innerJoin(applications, eq(applications.id, shops.application))
    .where(and(membership, eq(applications.state, 'approved'), eq(products.confirmed, true)));
  const history = await db.select({ link: links, title: products.draft, organization: applications.profile })
    .from(links).innerJoin(products, eq(products.id, links.product)).innerJoin(shops, eq(shops.id, links.cooperative))
    .innerJoin(applications, eq(applications.id, shops.application)).where(actor.side === 'producer' ? eq(products.producer, actor.id) : eq(links.cooperative, actor.id));
  return { actor, eligible, history };
}

export async function changeProductCooperation(db: DB, grant: Grant, input: Record<string, string>) {
  const actor = identity(grant);
  requireThat(actor);
  await db.transaction(async (tx) => {
    const proposing = input.action === 'propose';
    requireThat(proposing ? uuid(input.product) && uuid(input.cooperative) : uuid(input.id));
    const [link] = proposing ? [] : await tx.select().from(links).where(eq(links.id, input.id)).for('update');
    requireThat(proposing || link, 'Không tìm thấy liên kết sản phẩm.');
    const cooperative = link?.cooperative ?? input.cooperative;
    const productId = link?.product ?? input.product;
    const [candidate] = await tx.select({ producer: products.producer }).from(products).where(eq(products.id, productId));
    requireThat(candidate);
    await lockProducer(tx, candidate.producer);
    const [product] = await tx.select().from(products).where(eq(products.id, productId)).for('update');
    requireThat(product && (actor.side === 'producer' ? product.producer === actor.id : cooperative === actor.id), 'Liên kết không thuộc phạm vi của bạn.');
    const [membership] = await tx.select().from(cooperativeRecords).where(and(eq(cooperativeRecords.producer, product.producer),
      eq(cooperativeRecords.cooperative, cooperative), eq(cooperativeRecords.kind, 'membership'), eq(cooperativeRecords.status, 'active'))).for('update');
    const update = (values: Partial<typeof links.$inferInsert>) => tx.update(links).set({ ...values, changedAt: new Date() }).where(eq(links.id, link!.id));
    if (proposing) {
      const evidence = input.evidence.trim();
      requireThat(membership && product.confirmed && evidence.length && evidence.length <= 500, 'Cần tư cách thành viên còn hiệu lực và bằng chứng nguồn gốc.');
      const [created] = await tx.insert(links).values({ product: productId, cooperative, sender: actor.side, originEvidence: evidence }).onConflictDoNothing().returning();
      requireThat(created, 'Đã có liên kết hoặc đề xuất đang chờ.');
    } else if (link && (input.action === 'accept' || input.action === 'decline')) {
      requireThat(link.status === 'pending' && link.sender !== actor.side, 'Chỉ bên nhận được phản hồi đề xuất.');
      if (input.action === 'accept') {
        requireThat(membership && product.confirmed, 'Thành viên hoặc xác nhận sản phẩm không còn hiệu lực.');
        const [shop] = await tx.select({ owner: shops.owner }).from(shops).where(eq(shops.id, product.shop));
        requireThat(shop?.owner !== product.producer || !product.published || product.salesPaused, 'Dừng nhận đơn mới ở gian hàng riêng trước khi kích hoạt.');
        const conflicting = (await duplicateCandidates(tx, product)).filter(({ item, ownListing }) => ownListing && item.published && !item.salesPaused);
        requireThat(!conflicting.some(({ equivalent }) => equivalent === undefined), 'Cần kiểm duyệt nghi trùng trước khi kích hoạt.');
        requireThat(!conflicting.some(({ equivalent }) => equivalent), 'Dừng nhận đơn mới ở gian hàng riêng trước khi kích hoạt.');
      }
      await update({ status: input.action === 'accept' ? 'active' : 'declined' });
    } else if (link && input.action === 'withdraw') {
      const stockPlan = input.stockPlan.trim(), orderPlan = input.orderPlan.trim();
      requireThat(link.status === 'active' && stockPlan.length && stockPlan.length <= 500 && orderPlan.length && orderPlan.length <= 500,
        'Cần phương án cho hàng tồn và đơn đang thực hiện.');
      await update({ withdrawalBy: actor.side, stockPlan, orderPlan });
    } else if (link && input.action === 'close') {
      requireThat(link.status === 'active' && link.withdrawalBy && link.withdrawalBy !== actor.side, 'Chỉ bên còn lại được xác nhận phương án rút.');
      requireThat(input.stockPlan === link.stockPlan && input.orderPlan === link.orderPlan, 'Phương án đã đổi, hãy tải lại để xem.');
      await update({ status: 'ended' });
    } else requireThat(false);
  });
}

export async function hasActiveProductCooperation(db: DB, productId: string, producer: string, cooperative: string) {
  const [row] = await db.select({ id: links.id }).from(links).innerJoin(cooperativeRecords, and(
    eq(cooperativeRecords.cooperative, links.cooperative), eq(cooperativeRecords.producer, producer),
    eq(cooperativeRecords.kind, 'membership'), eq(cooperativeRecords.status, 'active')))
    .where(and(eq(links.product, productId), eq(links.cooperative, cooperative), inArray(links.status, ['active'])));
  return !!row;
}
