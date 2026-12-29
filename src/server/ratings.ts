import { and, eq, inArray, isNull, desc, sql } from 'drizzle-orm';
import { z } from 'zod';
import { type DB, requireThat } from './account';
import { type Grant, canAccess } from './authorization';
import { writeCaseEvidence } from './case-files';
import {
  ratings as r,
  checkoutOrders as o,
  checkoutBatches as b,
  shippedLots,
  products,
  shops,
  productQuestions,
  productCertificates,
  dispatchEvents,
} from './schema';
import { validOcop } from './ocop';
import { shipBy } from './dispatch';
export async function rate(
  db: DB,
  user: string,
  order: string,
  sku: string,
  stars: number,
  body: string,
  files: File[],
  edit: boolean,
  now = new Date(),
) {
  requireThat(
    [order, sku].every((x) => z.uuid().safeParse(x).success) &&
      Number.isInteger(stars) &&
      stars >= 1 &&
      stars <= 5 &&
      body.trim() &&
      body.length <= 1000 &&
      files.length <= 5,
    'Kiểm tra số sao, nhận xét và tối đa 5 ảnh.',
  );
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({ order: o })
      .from(o)
      .innerJoin(b, eq(o.batch, b.id))
      .innerJoin(shippedLots, eq(o.id, shippedLots.order))
      .where(and(eq(o.id, order), eq(b.owner, user), eq(shippedLots.sku, sku)))
      .for('update');
    requireThat(row && ['delivered', 'completed'].includes(row.order.status), 'Chỉ đánh giá hàng đã nhận.');
    const product = row.order.snapshot.lines.find((x) => x.sku === sku)!.product;
    const [old] = await tx
      .select()
      .from(r)
      .where(and(eq(r.order, order), eq(r.sku, sku)))
      .for('update');
    if (edit)
      requireThat(
        old && !old.hidden && !old.edited && +now - +old.created <= 7 * 86400000,
        'Chỉ sửa một lần trong 7 ngày.',
      );
    else requireThat(!old, 'Đã đánh giá dòng này.');
    const images = files.length ? await Promise.all(files.map(writeCaseEvidence)) : (old?.images ?? []);
    if (old)
      await tx
        .update(r)
        .set({
          body,
          stars,
          images,
          photosApproved: false,
          edited: now,
          original: { body: old.body, stars: old.stars, images: old.images },
        })
        .where(eq(r.id, old.id));
    else
      await tx
        .insert(r)
        .values({ order, sku, product, shop: row.order.shop, stars, body, images, created: now });
  });
}
export async function respond(
  db: DB,
  grant: Grant,
  id: string,
  action: string,
  message: string,
  version?: string,
) {
  requireThat(z.uuid().safeParse(id).success && message.trim() && message.length <= 1000);
  return db.transaction(async (tx) => {
    const [row] = await tx.select().from(r).where(eq(r.id, id)).for('update');
    requireThat(row && !row.hidden);
    if (action === 'publish')
      requireThat(
        row.images.length && version === (row.edited ?? row.created).toISOString(),
        'Ảnh đã thay đổi. Hãy kiểm tra lại.',
      );
    if (action === 'hide' || action === 'publish')
      requireThat(canAccess(grant, { action: 'moderation:review', target: { kind: 'platform' } }));
    else
      requireThat(
        ['report', 'reply'].includes(action) &&
          canAccess(grant, { action: 'shop:manage', target: { kind: 'shop', id: row.shop } }),
      );
    await tx
      .update(r)
      .set(
        action === 'publish'
          ? { photosApproved: true }
          : action === 'hide'
            ? { hidden: message }
            : action === 'report'
              ? { report: message }
              : { reply: message },
      )
      .where(eq(r.id, id));
  });
}
export function feedback(db: DB, product: string) {
  return db
    .select({
      id: r.id,
      version: sql<Date>`coalesce(${r.edited},${r.created})`.mapWith(r.created),
      stars: r.stars,
      body: r.body,
      reply: r.reply,
      photos: sql<number>`case when ${r.photosApproved} then jsonb_array_length(${r.images}) else 0 end`,
    })
    .from(r)
    .where(and(eq(r.product, product), isNull(r.hidden)))
    .orderBy(desc(r.created));
}
function formatRating(total: number, count: number) {
  return count
    ? (total / count).toFixed(1) + '/5 · ' + count + ' đánh giá'
    : 'Chưa có đánh giá';
}
export function ratingText(rows: { stars: number }[]) {
  return formatRating(rows.reduce((a, x) => a + x.stars, 0), rows.length);
}

export async function ratingSummaries(db: DB, ids: string[]) {
  if (!ids.length) return new Map<string, string>();
  const rows = await db
    .select({
      product: r.product,
      total: sql`sum(${r.stars})`.mapWith(Number),
      count: sql`count(*)`.mapWith(Number),
    })
    .from(r)
    .where(and(inArray(r.product, ids), isNull(r.hidden)))
    .groupBy(r.product);
  return new Map(rows.map(row => [row.product, formatRating(row.total, row.count)]));
}
export async function reputation(db: DB, id: string) {
  const [orders, questions, scores, certs, [store], history] = await Promise.all([
    db.select().from(o).where(eq(o.shop, id)),
    db
      .select({ answer: productQuestions.answer })
      .from(productQuestions)
      .innerJoin(products, eq(products.id, productQuestions.product))
      .where(eq(products.shop, id)),
    db
      .select({ stars: r.stars })
      .from(r)
      .where(and(eq(r.shop, id), isNull(r.hidden))),
    db
      .selectDistinct({ id: products.id })
      .from(products)
      .innerJoin(productCertificates, eq(productCertificates.product, products.id))
      .where(and(eq(products.shop, id), validOcop())),
    db.select().from(shops).where(eq(shops.id, id)),
    db
      .select({ kind: dispatchEvents.kind, order: o.id })
      .from(dispatchEvents)
      .innerJoin(o, eq(dispatchEvents.order, o.id))
      .where(eq(o.shop, id)),
  ]);
  const count = (kind: string) => history.filter((e) => e.kind === kind).length;
  const due = orders.filter(
    (x) => x.sellerConfirmedAt && x.status !== 'cancelled' && +shipBy(x)! <= Date.now(),
  );
  const required = orders.filter(
    (x) =>
      x.sellerConfirmedAt ||
      ['held_cod', 'allocated'].includes(x.status) ||
      history.some((e) => e.order === x.id && e.kind === 'timeout'),
  );
  const ratio = (n: number, d: number) =>
    d ? Math.round((100 * n) / d) + '% (' + n + '/' + d + ')' : 'Chưa đủ dữ liệu';
  return [
    ratingText(scores),
    'Xác nhận đúng hạn · ' + ratio(count('confirm'), required.length),
    'Hủy do quá hạn xác nhận · ' + ratio(count('timeout'), required.length),
    'Bàn giao đúng hạn · ' +
      ratio(due.filter((x) => x.shippedAt && +x.shippedAt <= +shipBy(x)!).length, due.length),
    'Phản hồi · ' + ratio(questions.filter((x) => x.answer).length, questions.length),
    certs.length + ' sản phẩm OCOP còn hiệu lực',
    store.activatedAt
      ? 'Hoạt động từ ' + store.activatedAt.toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
      : 'Ngày kích hoạt · Chưa đủ dữ liệu',
  ];
}
