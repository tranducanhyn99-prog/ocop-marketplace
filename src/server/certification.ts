import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { type DB, requireThat } from './account';
import type { Grant } from './authorization';
import { products, certificateRequests as requests, productCertificates as certs, events } from './schema';
import { shopId } from './revisions';
import { publicShop } from './cooperative';
import { updateOcop } from './ocop';
export function renewal(expiry: Date, now = new Date()) {
  const days = Math.ceil((+expiry - +now) / 86400000);
  return days <= 0 ? 0 : days <= 7 ? 7 : days <= 30 ? 30 : days <= 90 ? 90 : null;
}
async function match(db: DB, d: Record<string, string>) {
  requireThat(z.uuid().safeParse(d.product).success);
  const [p] = await db.select().from(products).where(eq(products.id, d.product)).for('update');
  requireThat(
    p?.published &&
      p.published.name === d.title &&
      d.holder &&
      d.holder === (await publicShop(db, p.shop))?.name,
    'Tên sản phẩm hoặc chủ thể không khớp bản đã duyệt.',
  );
  return p;
}
export async function submitCertificate(
  db: DB,
  g: Grant,
  actor: string,
  input: Record<string, string>,
  fileKey: string,
) {
  const shop = shopId(g);
  const parsed = z
    .object({
      title: z.string().trim(),
      holder: z.string().trim(),
      product: z.uuid(),
      certificate: z.string().trim().min(1).max(100),
      stars: z.enum(['3', '4', '5']),
      startsAt: z.iso.date(),
      expiresAt: z.iso.date(),
    })
    .safeParse(input);
  requireThat(
    parsed.success && fileKey && parsed.data.startsAt <= parsed.data.expiresAt,
    'Kiểm tra số chứng nhận và thời hạn.',
  );
  return db.transaction(async (tx) => {
    const p = await match(tx, parsed.data);
    requireThat(p.shop === shop);
    const [r] = await tx.insert(requests).values({ product: p.id, details: parsed.data, fileKey }).returning();
    await tx
      .insert(events)
      .values({
        actor,
        role: g.role,
        target: 'certificate/' + r.id,
        before: 'none',
        after: 'pending',
        reason: 'Nộp hồ sơ OCOP',
      });
    return r;
  });
}
export async function reviewCertificate(
  db: DB,
  g: Grant,
  actor: string,
  id: string,
  ok: boolean,
  reason: string,
) {
  requireThat(
    g.role === 'Moderator' && z.uuid().safeParse(id).success && reason.trim() && reason.length <= 500,
  );
  await db.transaction(async (tx) => {
    const [r] = await tx
      .update(requests)
      .set({ state: ok ? 'approved' : 'rejected', reason })
      .where(and(eq(requests.id, id), eq(requests.state, 'pending')))
      .returning();
    requireThat(r);
    if (ok) {
      await match(tx, r.details);
      await updateOcop(tx, g, actor, { ...r.details, action: 'verify', reason });
    }
  });
}
export async function approveLocal(db: DB, g: Grant, actor: string, id: string, reason: string) {
  requireThat(
    g.role === 'Moderator' && z.uuid().safeParse(id).success && reason.trim() && reason.length <= 500,
  );
  await db.transaction(async (tx) => {
    const [p] = await tx.select().from(products).where(eq(products.id, id)).for('update');
    requireThat(p?.published);
    const rows = await tx
      .select()
      .from(certs)
      .where(and(eq(certs.product, id), eq(certs.superseded, false)));
    requireThat(
      rows.length && rows.every((r) => !r.revoked && +r.expiresAt <= Date.now()),
      'Chỉ duyệt lại chứng nhận hết hạn thông thường.',
    );
    await tx.update(products).set({ localApproval: new Date() }).where(eq(products.id, id));
    await tx
      .insert(events)
      .values({ actor, role: g.role, target: 'ocop/' + id, before: 'expired', after: 'local', reason });
  });
}
