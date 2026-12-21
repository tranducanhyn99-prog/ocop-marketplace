import { and, eq, gt, lte, sql } from 'drizzle-orm';
import { z } from 'zod';
import { requireThat, type DB } from './account';
import { canAccess, type Grant } from './authorization';
import { events, productCertificates as records, products } from './schema';

export const validOcop = () => and(eq(records.superseded,false),eq(records.revoked, false), lte(records.startsAt, sql`now()`), gt(records.expiresAt, sql`now()`));

export async function updateOcop(db: DB, active: Grant, actor: string, input: Record<string, string>) {
  requireThat(canAccess(active, { action:'moderation:review', target:{ kind:'platform' } }) && z.uuid().safeParse(input.product).success);
  const reason = input.reason.trim();
  requireThat(reason.length && reason.length <= 500, 'Cần ghi căn cứ xác minh hoặc lý do thu hồi.');
  await db.transaction(async (tx) => {
    const [product] = await tx.select({ id:products.id,published:products.published }).from(products).where(eq(products.id,input.product)).for('update');
    requireThat(product?.published, 'Không tìm thấy sản phẩm.');
    const reference = input.certificate.trim();
    requireThat(reference.length > 0 && reference.length <= 100, 'Cần số chứng nhận hợp lệ.');
    const where = and(eq(records.product, product.id), eq(records.certificate, reference));
    if (input.action === 'revoke') {
      const [row] = await tx.update(records).set({ revoked:true }).where(and(where, eq(records.revoked,false))).returning();
      requireThat(row, 'Không tìm thấy chứng nhận còn hiệu lực để thu hồi.');
    } else {
      requireThat(input.action === 'verify');
      const day = (value: string) => {
        const date = new Date(value + 'T00:00:00+07:00');
        requireThat(/^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(+date) && new Date(+date + 7 * 3600000).toISOString().slice(0,10) === value, 'Ngày chứng nhận không hợp lệ.');
        return date;
      };
      const startsAt = day(input.startsAt), expiresAt = new Date(+day(input.expiresAt) + 86_400_000), stars = Number(input.stars);
      requireThat([3,4,5].includes(stars) && +expiresAt > +startsAt && +startsAt<=Date.now() && +expiresAt > Date.now(), 'Hạng sao hoặc thời hạn không hợp lệ.');
      await tx.update(records).set({superseded:true}).where(eq(records.product,product.id));
      await tx.update(products).set({localApproval:null}).where(eq(products.id,product.id));
      const [row] = await tx.insert(records).values({ product:product.id, certificate:reference, stars, startsAt, expiresAt }).onConflictDoNothing().returning();
      requireThat(row, 'Đã có số chứng nhận này cho sản phẩm; dùng số mới để ghi gia hạn.');
    }
    await tx.insert(events).values({ actor, role:active.role, target:`ocop/${product.id}/${reference}`, before: input.action === 'revoke' ? 'verified' : 'none', after: input.action === 'revoke' ? 'revoked' : 'verified', reason });
  });
}
