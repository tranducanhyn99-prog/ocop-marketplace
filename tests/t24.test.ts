import { expect, it } from 'vitest';
import { db } from './fixture';
import { item } from './catalog-fixture';
import { publicProduct } from '../src/server/public-product';
import { renewal, approveLocal, submitCertificate, reviewCertificate } from '../src/server/certification';
import { productCertificates } from '../src/server/schema';
import { eq } from 'drizzle-orm';
it('keeps 90/30/7 day alerts, blocks expired certificates until local review, distinguishes revocation', async () => {
  const { product: p, owner, seller, mod } = await item();
  expect([91, 90, 29, 7, 0].map((d) => renewal(new Date(d * 86400000), new Date(0)))).toEqual([
    null,
    90,
    30,
    7,
    0,
  ]);
  const input = {
    product: p.id,
    certificate: crypto.randomUUID(),
    stars: '4',
    startsAt: '2025-01-01',
    expiresAt: '2035-01-01',
    holder: 'HTX Mẫu',
    title: p.draft.name,
  };
  const req = await submitCertificate(db, seller, owner.id, input, 'file-key');
  await expect(reviewCertificate(db, seller, owner.id, req.id, true, 'Đúng')).rejects.toThrow();
  await reviewCertificate(db, mod, owner.id, req.id, true, 'Đúng');
  expect((await publicProduct(db, p.id))?.ocop?.stars).toBe(4);
  await db
    .update(productCertificates)
    .set({ expiresAt: new Date(0) })
    .where(eq(productCertificates.product, p.id));
  expect(await publicProduct(db, p.id)).toBeUndefined();
  await approveLocal(db, mod, owner.id, p.id, 'Đã duyệt lại');
  expect((await publicProduct(db, p.id))?.ocop).toBeUndefined();
  await db.update(productCertificates).set({ revoked: true }).where(eq(productCertificates.product, p.id));
  expect(await publicProduct(db, p.id)).toBeUndefined();
});
it('delivers reminders once and detaches the badge after a material revision', async () => {
  const { sendReminders } = await import('../src/server/reminders');
  const { revise, decide } = await import('../src/server/revisions');
  const { product: p, owner, seller, mod } = await item();
  const now = new Date(),
    expiresAt = new Date(+now + 90 * 86400000);
  const [c] = await db
    .insert(productCertificates)
    .values({
      product: p.id,
      certificate: crypto.randomUUID(),
      stars: 3,
      startsAt: new Date(+now - 10000),
      expiresAt,
    })
    .returning();
  expect(await sendReminders(db, now)).toContain(c.id);
  expect(await sendReminders(db, now)).not.toContain(c.id);
  await revise(db, seller, owner.id, { id: p.id, name: 'Tên hàng thay thế' });
  await decide(db, mod, owner.id, p.id, 'approve', '');
  expect((await publicProduct(db, p.id))?.ocop).toBeUndefined();
});
